import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, type Repository } from 'typeorm';
import { CustomerOrmEntity } from '../../../../../../customers/infrastructure/adapters/outbound/persistence/entities/customer.orm-entity.js';
import { ProductOrmEntity } from '../../../../../../products/infrastructure/adapters/outbound/persistence/entities/product.orm-entity.js';
import type { Order } from '../../../../../domain/entities/order.entity.js';
import type {
  CompleteTransactionPersistenceInput,
  CompleteTransactionPersistenceResult,
  CreateOrderWithReservationInput,
  OrderRepositoryPort,
} from '../../../../../domain/ports/order.repository.port.js';
import { DeliveryOrmEntity } from '../entities/delivery.orm-entity.js';
import { OrderOrmEntity } from '../entities/order.orm-entity.js';
import { DeliveryMapper } from '../mappers/delivery.mapper.js';
import { OrderMapper } from '../mappers/order.mapper.js';

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const err = error as { code?: string; driverError?: { code?: string } };
  return err.code === '23505' || err.driverError?.code === '23505';
}

@Injectable()
export class TypeOrmOrderRepository implements OrderRepositoryPort {
  constructor(
    @InjectRepository(OrderOrmEntity)
    private readonly repository: Repository<OrderOrmEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async createWithStockReservation(
    data: CreateOrderWithReservationInput,
  ): Promise<Order> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const existing = await manager.findOne(OrderOrmEntity, {
          where: { idempotencyKey: data.idempotencyKey },
        });

        if (existing) {
          this.assertMatchingPayload(existing, data);
          return OrderMapper.toDomain(existing);
        }

        const product = await manager.findOne(ProductOrmEntity, {
          where: { id: data.productId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!product) {
          throw new NotFoundException(
            `Product with id "${data.productId}" not found`,
          );
        }

        if (product.units < data.quantity) {
          throw new ConflictException(
            `Insufficient stock: requested ${data.quantity}, available ${product.units}`,
          );
        }

        // Reserva atómica de stock para evitar sobreventa en compras concurrentes
        product.units -= data.quantity;
        await manager.save(ProductOrmEntity, product);

        // Crea o actualiza el cliente usando email como clave única y lo enlaza vía user_id
        const normalizedEmail = data.email.trim().toLowerCase();
        let customer = await manager.findOne(CustomerOrmEntity, {
          where: { email: normalizedEmail },
        });
        if (customer) {
          customer.name = data.name;
          customer.phone = data.phone;
          customer.country = data.country;
          customer.city = data.city;
          customer.address = data.address;
          customer = await manager.save(CustomerOrmEntity, customer);
        } else {
          const newCustomer = manager.create(CustomerOrmEntity, {
            name: data.name,
            email: normalizedEmail,
            phone: data.phone,
            country: data.country,
            city: data.city,
            address: data.address,
          });
          customer = await manager.save(CustomerOrmEntity, newCustomer);
        }

        const productAmount = Number(
          (Number(product.price) * data.quantity).toFixed(2),
        );
        const totalAmount = Number(
          (productAmount + data.baseFee + data.deliveryFee).toFixed(2),
        );

        const orderEntity = manager.create(OrderOrmEntity, {
          productId: product.id,
          quantity: data.quantity,
          productAmount: productAmount.toFixed(2),
          baseFee: data.baseFee.toFixed(2),
          deliveryFee: data.deliveryFee.toFixed(2),
          totalAmount: totalAmount.toFixed(2),
          status: 'PENDING',
          name: data.name,
          country: data.country,
          city: data.city,
          address: data.address,
          email: normalizedEmail,
          phone: data.phone,
          paymentReference: null,
          externalTransactionId: null,
          idempotencyKey: data.idempotencyKey,
          userId: customer.id,
        });

        const saved = await manager.save(OrderOrmEntity, orderEntity);
        return OrderMapper.toDomain(saved);
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        const existing = await this.repository.findOne({
          where: { idempotencyKey: data.idempotencyKey },
        });
        if (existing) {
          this.assertMatchingPayload(existing, data);
          return OrderMapper.toDomain(existing);
        }
      }
      throw error;
    }
  }

  async findById(transactionId: string): Promise<Order | null> {
    const entity = await this.repository.findOne({ where: { transactionId } });
    return entity ? OrderMapper.toDomain(entity) : null;
  }

  async findResultById(
    transactionId: string,
  ): Promise<CompleteTransactionPersistenceResult | null> {
    const orderEntity = await this.repository.findOne({
      where: { transactionId },
    });
    if (!orderEntity) {
      return null;
    }

    const deliveryEntity = await this.dataSource
      .getRepository(DeliveryOrmEntity)
      .findOne({ where: { transactionId } });

    return {
      order: OrderMapper.toDomain(orderEntity),
      delivery: deliveryEntity ? DeliveryMapper.toDomain(deliveryEntity) : null,
    };
  }

  async completeTransaction(
    input: CompleteTransactionPersistenceInput,
  ): Promise<CompleteTransactionPersistenceResult> {
    return this.dataSource.transaction(async (manager) => {
      const orderEntity = await manager.findOne(OrderOrmEntity, {
        where: { transactionId: input.transactionId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!orderEntity) {
        throw new NotFoundException(
          `Transaction with id "${input.transactionId}" not found`,
        );
      }

      if (orderEntity.status !== 'PENDING') {
        throw new ConflictException(
          `Transaction "${input.transactionId}" cannot be processed because its status is "${orderEntity.status}"`,
        );
      }

      orderEntity.status = input.status;
      orderEntity.paymentReference = input.paymentReference;
      orderEntity.externalTransactionId = input.externalTransactionId;
      const savedOrder = await manager.save(OrderOrmEntity, orderEntity);

      if (input.status !== 'APPROVED') {
        // Libera el stock reservado en POST /transactions cuando el pago falla o es rechazado
        const productEntity = await manager.findOne(ProductOrmEntity, {
          where: { id: orderEntity.productId },
          lock: { mode: 'pessimistic_write' },
        });

        if (productEntity) {
          productEntity.units += orderEntity.quantity;
          await manager.save(ProductOrmEntity, productEntity);
        }

        return {
          order: OrderMapper.toDomain(savedOrder),
          delivery: null,
        };
      }

      // El stock ya fue descontado atómicamente al crear la transacción (sin doble descuento)
      const deliveryEntity = manager.create(DeliveryOrmEntity, {
        transactionId: orderEntity.transactionId,
        productId: orderEntity.productId,
        quantity: orderEntity.quantity,
        name: orderEntity.name,
        country: orderEntity.country,
        city: orderEntity.city,
        address: orderEntity.address,
        email: orderEntity.email,
        phone: orderEntity.phone,
        status: 'ASSIGNED',
      });
      const savedDelivery = await manager.save(
        DeliveryOrmEntity,
        deliveryEntity,
      );

      return {
        order: OrderMapper.toDomain(savedOrder),
        delivery: DeliveryMapper.toDomain(savedDelivery),
      };
    });
  }

  private assertMatchingPayload(
    existing: OrderOrmEntity,
    incoming: CreateOrderWithReservationInput,
  ): void {
    if (
      existing.productId !== incoming.productId ||
      existing.quantity !== incoming.quantity
    ) {
      throw new ConflictException(
        'Idempotency-Key already used with a different payload',
      );
    }
  }
}
