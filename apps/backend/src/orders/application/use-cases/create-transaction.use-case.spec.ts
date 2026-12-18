import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  BASE_FEE,
  DELIVERY_FEE,
} from '../../domain/constants/order-fees.constants.js';
import { Order } from '../../domain/entities/order.entity.js';
import {
  ORDER_REPOSITORY,
  type OrderRepositoryPort,
} from '../../domain/ports/order.repository.port.js';
import { CreateTransactionUseCase } from './create-transaction.use-case.js';

describe('CreateTransactionUseCase', () => {
  let useCase: CreateTransactionUseCase;
  let orderRepository: {
    createWithStockReservation: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    findResultById: ReturnType<typeof vi.fn>;
    completeTransaction: ReturnType<typeof vi.fn>;
  };

  const productId = '550e8400-e29b-41d4-a716-446655440000';
  const transactionId = '660e8400-e29b-41d4-a716-446655440001';
  const idempotencyKey = '770e8400-e29b-41d4-a716-446655440099';

  const validDto = {
    productId,
    quantity: 2,
    name: 'María Gómez',
    country: 'Colombia',
    city: 'Medellín',
    address: 'Calle 10 # 43A - 25',
    email: 'maria@example.com',
    phone: '+57 300 123 4567',
  };

  beforeEach(async () => {
    orderRepository = {
      createWithStockReservation: vi.fn(),
      findById: vi.fn(),
      findResultById: vi.fn(),
      completeTransaction: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CreateTransactionUseCase,
        {
          provide: ORDER_REPOSITORY,
          useValue: orderRepository satisfies OrderRepositoryPort,
        },
      ],
    }).compile();

    useCase = moduleRef.get(CreateTransactionUseCase);
  });

  it('delegates atomic stock reservation and order creation with Idempotency-Key', async () => {
    const createdOrder = new Order(
      transactionId,
      productId,
      2,
      200000,
      BASE_FEE,
      DELIVERY_FEE,
      208000,
      'PENDING',
      validDto.name,
      validDto.country,
      validDto.city,
      validDto.address,
      validDto.email,
      validDto.phone,
      null,
      null,
      idempotencyKey,
    );
    orderRepository.createWithStockReservation.mockResolvedValue(createdOrder);

    const result = await useCase.execute(validDto, `  ${idempotencyKey}  `);

    expect(result).toEqual(createdOrder);
    expect(orderRepository.createWithStockReservation).toHaveBeenCalledWith({
      idempotencyKey,
      productId,
      quantity: 2,
      baseFee: BASE_FEE,
      deliveryFee: DELIVERY_FEE,
      name: 'María Gómez',
      country: 'Colombia',
      city: 'Medellín',
      address: 'Calle 10 # 43A - 25',
      email: 'maria@example.com',
      phone: '+57 300 123 4567',
    });
  });

  it('throws BadRequestException when Idempotency-Key header is missing or blank', () => {
    expect(() => useCase.execute(validDto, undefined)).toThrow(
      BadRequestException,
    );
    expect(() => useCase.execute(validDto, '   ')).toThrow(BadRequestException);
    expect(orderRepository.createWithStockReservation).not.toHaveBeenCalled();
  });

  it('throws BadRequestException for invalid payload fields', () => {
    expect(() =>
      useCase.execute({ ...validDto, productId: 'not-a-uuid' }, idempotencyKey),
    ).toThrow(BadRequestException);

    expect(() =>
      useCase.execute({ ...validDto, quantity: 0 }, idempotencyKey),
    ).toThrow(BadRequestException);

    expect(() =>
      useCase.execute({ ...validDto, email: 'invalid-email' }, idempotencyKey),
    ).toThrow(BadRequestException);
  });
});
