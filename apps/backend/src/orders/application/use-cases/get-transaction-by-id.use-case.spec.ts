import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Order } from '../../domain/entities/order.entity.js';
import {
  ORDER_REPOSITORY,
  type OrderRepositoryPort,
} from '../../domain/ports/order.repository.port.js';
import { GetTransactionByIdUseCase } from './get-transaction-by-id.use-case.js';

describe('GetTransactionByIdUseCase', () => {
  const transactionId = '660e8400-e29b-41d4-a716-446655440001';
  const sampleOrder = new Order(
    transactionId,
    '550e8400-e29b-41d4-a716-446655440000',
    2,
    200000,
    5000,
    3000,
    208000,
    'APPROVED',
    'María Gómez',
    'Colombia',
    'Medellín',
    'Calle 10 # 43A - 25',
    'maria@example.com',
    '+57 300 123 4567',
    transactionId,
    'ext-tx-1',
    'idem-1',
    '880e8400-e29b-41d4-a716-446655440010',
  );

  it('returns order and delivery when transaction exists', async () => {
    const orderRepository: OrderRepositoryPort = {
      createWithStockReservation: vi.fn(),
      findById: vi.fn(),
      findResultById: vi
        .fn()
        .mockResolvedValue({ order: sampleOrder, delivery: null }),
      completeTransaction: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        GetTransactionByIdUseCase,
        { provide: ORDER_REPOSITORY, useValue: orderRepository },
      ],
    }).compile();

    const useCase = moduleRef.get(GetTransactionByIdUseCase);
    await expect(useCase.execute(transactionId)).resolves.toEqual({
      order: sampleOrder,
      delivery: null,
    });
  });

  it('throws NotFoundException when transaction does not exist', async () => {
    const orderRepository: OrderRepositoryPort = {
      createWithStockReservation: vi.fn(),
      findById: vi.fn(),
      findResultById: vi.fn().mockResolvedValue(null),
      completeTransaction: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        GetTransactionByIdUseCase,
        { provide: ORDER_REPOSITORY, useValue: orderRepository },
      ],
    }).compile();

    const useCase = moduleRef.get(GetTransactionByIdUseCase);
    await expect(useCase.execute(transactionId)).rejects.toThrow(
      NotFoundException,
    );
  });
});
