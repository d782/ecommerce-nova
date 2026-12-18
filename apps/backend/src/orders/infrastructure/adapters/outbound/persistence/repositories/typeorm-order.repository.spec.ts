import { ConflictException, NotFoundException } from '@nestjs/common';
import type { DataSource, EntityManager, Repository } from 'typeorm';
import { CustomerOrmEntity } from '../../../../../../customers/infrastructure/adapters/outbound/persistence/entities/customer.orm-entity.js';
import { ProductOrmEntity } from '../../../../../../products/infrastructure/adapters/outbound/persistence/entities/product.orm-entity.js';
import { DeliveryOrmEntity } from '../entities/delivery.orm-entity.js';
import { OrderOrmEntity } from '../entities/order.orm-entity.js';
import { TypeOrmOrderRepository } from './typeorm-order.repository.js';

describe('TypeOrmOrderRepository', () => {
  const transactionId = '660e8400-e29b-41d4-a716-446655440001';
  const productId = '550e8400-e29b-41d4-a716-446655440000';
  const customerId = '880e8400-e29b-41d4-a716-446655440010';
  const idempotencyKey = 'idem-key-123';

  const makePendingOrderOrm = (): OrderOrmEntity => ({
    transactionId,
    productId,
    quantity: 2,
    productAmount: '200000.00',
    baseFee: '5000.00',
    deliveryFee: '3000.00',
    totalAmount: '208000.00',
    status: 'PENDING',
    name: 'María Gómez',
    country: 'Colombia',
    city: 'Medellín',
    address: 'Calle 10 # 43A - 25',
    email: 'maria@example.com',
    phone: '+57 300 123 4567',
    paymentReference: null,
    externalTransactionId: null,
    idempotencyKey,
    userId: customerId,
  });

  const makeProductOrm = (units: number): ProductOrmEntity => ({
    id: productId,
    name: 'Audífonos',
    units,
    description: 'Audífonos inalámbricos',
    price: '100000.00',
    imageUrl: 'https://example.com/headphones.png',
  });

  const reserveInput = {
    idempotencyKey,
    productId,
    quantity: 2,
    baseFee: 5000,
    deliveryFee: 3000,
    name: 'María Gómez',
    country: 'Colombia',
    city: 'Medellín',
    address: 'Calle 10 # 43A - 25',
    email: 'maria@example.com',
    phone: '+57 300 123 4567',
  };

  describe('createWithStockReservation', () => {
    it('locks product row, decrements stock, upserts customer by email, and creates PENDING order linked via userId', async () => {
      const productOrm = makeProductOrm(5);
      const findOneMock = vi.fn().mockImplementation((entity: unknown) => {
        if (entity === OrderOrmEntity) return Promise.resolve(null);
        if (entity === ProductOrmEntity) return Promise.resolve(productOrm);
        if (entity === CustomerOrmEntity) return Promise.resolve(null);
        return Promise.resolve(null);
      });
      const createMock = vi
        .fn()
        .mockImplementation((entity: unknown, data: object) => {
          if (entity === CustomerOrmEntity) {
            return { id: customerId, ...data };
          }
          return { transactionId, ...data };
        });
      const saveMock = vi
        .fn()
        .mockImplementation((_entity: unknown, value: unknown) =>
          Promise.resolve(value),
        );

      const manager = {
        findOne: findOneMock,
        create: createMock,
        save: saveMock,
      } as unknown as EntityManager;
      const transactionMock = vi
        .fn()
        .mockImplementation((cb: (m: EntityManager) => Promise<unknown>) =>
          cb(manager),
        );

      const repo = new TypeOrmOrderRepository(
        { findOne: vi.fn() } as unknown as Repository<OrderOrmEntity>,
        { transaction: transactionMock } as unknown as DataSource,
      );

      const result = await repo.createWithStockReservation(reserveInput);

      expect(findOneMock).toHaveBeenCalledWith(ProductOrmEntity, {
        where: { id: productId },
        lock: { mode: 'pessimistic_write' },
      });
      expect(productOrm.units).toBe(3);
      expect(result.status).toBe('PENDING');
      expect(result.productAmount).toBe(200000);
      expect(result.totalAmount).toBe(208000);
      expect(result.idempotencyKey).toBe(idempotencyKey);
      expect(result.userId).toBe(customerId);
    });

    it('returns existing order without deducting stock again on duplicate Idempotency-Key', async () => {
      const existingOrder = makePendingOrderOrm();
      const findOneMock = vi.fn().mockResolvedValueOnce(existingOrder);
      const saveMock = vi.fn();

      const manager = {
        findOne: findOneMock,
        create: vi.fn(),
        save: saveMock,
      } as unknown as EntityManager;

      const repo = new TypeOrmOrderRepository(
        { findOne: vi.fn() } as unknown as Repository<OrderOrmEntity>,
        {
          transaction: vi
            .fn()
            .mockImplementation((cb: (m: EntityManager) => Promise<unknown>) =>
              cb(manager),
            ),
        } as unknown as DataSource,
      );

      const result = await repo.createWithStockReservation(reserveInput);

      expect(result.transactionId).toBe(transactionId);
      expect(saveMock).not.toHaveBeenCalled();
    });

    it('throws ConflictException when same Idempotency-Key is reused with different quantity', async () => {
      const existingOrder = makePendingOrderOrm();
      const manager = {
        findOne: vi.fn().mockResolvedValueOnce(existingOrder),
        create: vi.fn(),
        save: vi.fn(),
      } as unknown as EntityManager;

      const repo = new TypeOrmOrderRepository(
        { findOne: vi.fn() } as unknown as Repository<OrderOrmEntity>,
        {
          transaction: vi
            .fn()
            .mockImplementation((cb: (m: EntityManager) => Promise<unknown>) =>
              cb(manager),
            ),
        } as unknown as DataSource,
      );

      await expect(
        repo.createWithStockReservation({ ...reserveInput, quantity: 4 }),
      ).rejects.toThrow(ConflictException);
    });

    it('recovers from concurrent unique constraint violation (23505) and returns existing order', async () => {
      const existingOrder = makePendingOrderOrm();
      const repoFindOneMock = vi.fn().mockResolvedValue(existingOrder);

      const repo = new TypeOrmOrderRepository(
        { findOne: repoFindOneMock } as unknown as Repository<OrderOrmEntity>,
        {
          transaction: vi.fn().mockRejectedValue({ code: '23505' }),
        } as unknown as DataSource,
      );

      const result = await repo.createWithStockReservation(reserveInput);

      expect(result.transactionId).toBe(transactionId);
      expect(repoFindOneMock).toHaveBeenCalledWith({
        where: { idempotencyKey },
      });
    });

    it('throws ConflictException when stock is insufficient under lock', async () => {
      const productOrm = makeProductOrm(1);
      const saveMock = vi.fn();
      const manager = {
        findOne: vi.fn().mockImplementation((entity: unknown) => {
          if (entity === OrderOrmEntity) return Promise.resolve(null);
          if (entity === ProductOrmEntity) return Promise.resolve(productOrm);
          return Promise.resolve(null);
        }),
        create: vi.fn(),
        save: saveMock,
      } as unknown as EntityManager;

      const repo = new TypeOrmOrderRepository(
        { findOne: vi.fn() } as unknown as Repository<OrderOrmEntity>,
        {
          transaction: vi
            .fn()
            .mockImplementation((cb: (m: EntityManager) => Promise<unknown>) =>
              cb(manager),
            ),
        } as unknown as DataSource,
      );

      await expect(
        repo.createWithStockReservation(reserveInput),
      ).rejects.toThrow(ConflictException);
      expect(saveMock).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when product does not exist', async () => {
      const manager = {
        findOne: vi.fn().mockResolvedValue(null),
        create: vi.fn(),
        save: vi.fn(),
      } as unknown as EntityManager;

      const repo = new TypeOrmOrderRepository(
        { findOne: vi.fn() } as unknown as Repository<OrderOrmEntity>,
        {
          transaction: vi
            .fn()
            .mockImplementation((cb: (m: EntityManager) => Promise<unknown>) =>
              cb(manager),
            ),
        } as unknown as DataSource,
      );

      await expect(
        repo.createWithStockReservation(reserveInput),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('completeTransaction', () => {
    it('updates order and creates delivery on APPROVED without deducting stock twice', async () => {
      const orderOrm = makePendingOrderOrm();
      const findOneMock = vi.fn().mockResolvedValue(orderOrm);
      const createMock = vi
        .fn()
        .mockImplementation((_entity: unknown, data: object) => ({
          id: '770e8400-e29b-41d4-a716-446655440002',
          ...data,
        }));
      const saveMock = vi
        .fn()
        .mockImplementation((_entity: unknown, value: unknown) =>
          Promise.resolve(value),
        );

      const manager = {
        findOne: findOneMock,
        create: createMock,
        save: saveMock,
      } as unknown as EntityManager;
      const transactionMock = vi
        .fn()
        .mockImplementation((cb: (m: EntityManager) => Promise<unknown>) =>
          cb(manager),
        );

      const repo = new TypeOrmOrderRepository(
        {} as Repository<OrderOrmEntity>,
        { transaction: transactionMock } as unknown as DataSource,
      );

      const result = await repo.completeTransaction({
        transactionId,
        status: 'APPROVED',
        paymentReference: 'pay-ok-1',
        externalTransactionId: 'ext-tx-ok-1',
      });

      expect(transactionMock).toHaveBeenCalledTimes(1);
      expect(result.order.status).toBe('APPROVED');
      expect(result.order.paymentReference).toBe('pay-ok-1');
      expect(result.order.externalTransactionId).toBe('ext-tx-ok-1');
      expect(findOneMock).toHaveBeenCalledTimes(1);
      expect(saveMock).not.toHaveBeenCalledWith(
        ProductOrmEntity,
        expect.anything(),
      );
      expect(result.delivery).toMatchObject({
        transactionId,
        productId,
        quantity: 2,
        status: 'ASSIGNED',
      });
    });

    it('updates order and restores reserved stock when DECLINED', async () => {
      const orderOrm = makePendingOrderOrm();
      const productOrm = makeProductOrm(3);
      const findOneMock = vi.fn().mockImplementation((entity: unknown) => {
        if (entity === OrderOrmEntity) return Promise.resolve(orderOrm);
        if (entity === ProductOrmEntity) return Promise.resolve(productOrm);
        return Promise.resolve(null);
      });
      const createMock = vi.fn();
      const saveMock = vi
        .fn()
        .mockImplementation((_entity: unknown, value: unknown) =>
          Promise.resolve(value),
        );

      const manager = {
        findOne: findOneMock,
        create: createMock,
        save: saveMock,
      } as unknown as EntityManager;

      const repo = new TypeOrmOrderRepository(
        {} as Repository<OrderOrmEntity>,
        {
          transaction: vi
            .fn()
            .mockImplementation((cb: (m: EntityManager) => Promise<unknown>) =>
              cb(manager),
            ),
        } as unknown as DataSource,
      );

      const result = await repo.completeTransaction({
        transactionId,
        status: 'DECLINED',
        paymentReference: 'pay-declined-1',
        externalTransactionId: 'ext-tx-declined-1',
      });

      expect(result.order.status).toBe('DECLINED');
      expect(result.delivery).toBeNull();
      expect(productOrm.units).toBe(5);
      expect(createMock).not.toHaveBeenCalledWith(
        DeliveryOrmEntity,
        expect.anything(),
      );
    });
  });
});
