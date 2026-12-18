import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Delivery } from '../../domain/entities/delivery.entity.js';
import { Order } from '../../domain/entities/order.entity.js';
import {
  ORDER_REPOSITORY,
  type OrderRepositoryPort,
} from '../../domain/ports/order.repository.port.js';
import {
  PAYMENT_GATEWAY,
  type PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port.js';
import { CompleteTransactionUseCase } from './complete-transaction.use-case.js';

describe('CompleteTransactionUseCase', () => {
  let useCase: CompleteTransactionUseCase;
  let orderRepository: {
    createWithStockReservation: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    findResultById: ReturnType<typeof vi.fn>;
    completeTransaction: ReturnType<typeof vi.fn>;
  };
  let paymentGateway: {
    getAcceptanceTokens: ReturnType<typeof vi.fn>;
    getTokenizationPublicKey: ReturnType<typeof vi.fn>;
    tokenizeCard: ReturnType<typeof vi.fn>;
    getTransactionStatus: ReturnType<typeof vi.fn>;
    processPayment: ReturnType<typeof vi.fn>;
  };

  const transactionId = '660e8400-e29b-41d4-a716-446655440001';
  const productId = '550e8400-e29b-41d4-a716-446655440000';

  const pendingOrder = new Order(
    transactionId,
    productId,
    2,
    200000,
    5000,
    3000,
    208000,
    'PENDING',
    'María Gómez',
    'Colombia',
    'Medellín',
    'Calle 10 # 43A - 25',
    'maria@example.com',
    '+57 300 123 4567',
    null,
  );

  const validCardDto = {
    cardNumber: '4532 0151 1283 0366',
    cardHolder: 'María Gómez',
    expiry: '08/29',
    cvc: '123',
  };

  beforeEach(async () => {
    orderRepository = {
      createWithStockReservation: vi.fn(),
      findById: vi.fn(),
      findResultById: vi.fn(),
      completeTransaction: vi.fn(),
    };
    paymentGateway = {
      getAcceptanceTokens: vi.fn(),
      getTokenizationPublicKey: vi.fn(),
      tokenizeCard: vi.fn(),
      getTransactionStatus: vi.fn(),
      processPayment: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        CompleteTransactionUseCase,
        {
          provide: ORDER_REPOSITORY,
          useValue: orderRepository satisfies OrderRepositoryPort,
        },
        {
          provide: PAYMENT_GATEWAY,
          useValue: paymentGateway satisfies PaymentGatewayPort,
        },
      ],
    }).compile();

    useCase = moduleRef.get(CompleteTransactionUseCase);
  });

  it('marks transaction as DECLINED and returns delivery: null when gateway declines', async () => {
    const declinedOrder = new Order(
      transactionId,
      productId,
      2,
      200000,
      5000,
      3000,
      208000,
      'DECLINED',
      pendingOrder.name,
      pendingOrder.country,
      pendingOrder.city,
      pendingOrder.address,
      pendingOrder.email,
      pendingOrder.phone,
      'pay-ref-123',
    );

    orderRepository.findById.mockResolvedValue(pendingOrder);
    paymentGateway.processPayment.mockResolvedValue({
      status: 'DECLINED',
      paymentReference: 'pay-ref-123',
      externalTransactionId: 'ext-declined-123',
    });
    orderRepository.completeTransaction.mockResolvedValue({
      order: declinedOrder,
      delivery: null,
    });

    const result = await useCase.execute(transactionId, validCardDto);

    expect(result).toEqual({ order: declinedOrder, delivery: null });
    expect(orderRepository.completeTransaction).toHaveBeenCalledWith({
      transactionId,
      status: 'DECLINED',
      paymentReference: 'pay-ref-123',
      externalTransactionId: 'ext-declined-123',
    });
  });

  it('completes APPROVED transaction and returns order with assigned delivery', async () => {
    const approvedOrder = new Order(
      transactionId,
      productId,
      2,
      200000,
      5000,
      3000,
      208000,
      'APPROVED',
      pendingOrder.name,
      pendingOrder.country,
      pendingOrder.city,
      pendingOrder.address,
      pendingOrder.email,
      pendingOrder.phone,
      'pay-approved-999',
    );
    const delivery = new Delivery(
      '770e8400-e29b-41d4-a716-446655440002',
      transactionId,
      productId,
      2,
      pendingOrder.name,
      pendingOrder.country,
      pendingOrder.city,
      pendingOrder.address,
      pendingOrder.email,
      pendingOrder.phone,
      'ASSIGNED',
    );

    orderRepository.findById.mockResolvedValue(pendingOrder);
    paymentGateway.processPayment.mockResolvedValue({
      status: 'APPROVED',
      paymentReference: 'pay-approved-999',
      externalTransactionId: 'ext-approved-999',
    });
    orderRepository.completeTransaction.mockResolvedValue({
      order: approvedOrder,
      delivery,
    });

    const result = await useCase.execute(transactionId, validCardDto);

    expect(result).toEqual({ order: approvedOrder, delivery });
    expect(orderRepository.completeTransaction).toHaveBeenCalledWith({
      transactionId,
      status: 'APPROVED',
      paymentReference: 'pay-approved-999',
      externalTransactionId: 'ext-approved-999',
    });
  });

  it('persists ERROR status when payment gateway throws unexpectedly', async () => {
    const errorOrder = new Order(
      transactionId,
      productId,
      2,
      200000,
      5000,
      3000,
      208000,
      'ERROR',
      pendingOrder.name,
      pendingOrder.country,
      pendingOrder.city,
      pendingOrder.address,
      pendingOrder.email,
      pendingOrder.phone,
      null,
    );

    orderRepository.findById.mockResolvedValue(pendingOrder);
    paymentGateway.processPayment.mockRejectedValue(new Error('Network down'));
    orderRepository.completeTransaction.mockResolvedValue({
      order: errorOrder,
      delivery: null,
    });

    const result = await useCase.execute(transactionId, validCardDto);

    expect(result.order.status).toBe('ERROR');
    expect(orderRepository.completeTransaction).toHaveBeenCalledWith({
      transactionId,
      status: 'ERROR',
      paymentReference: null,
      externalTransactionId: null,
    });
  });

  it('throws NotFoundException if transaction does not exist', async () => {
    orderRepository.findById.mockResolvedValue(null);

    await expect(useCase.execute(transactionId, validCardDto)).rejects.toThrow(
      NotFoundException,
    );
    expect(paymentGateway.processPayment).not.toHaveBeenCalled();
  });

  it('throws ConflictException if transaction is not PENDING', async () => {
    const alreadyApproved = new Order(
      transactionId,
      productId,
      2,
      200000,
      5000,
      3000,
      208000,
      'APPROVED',
      pendingOrder.name,
      pendingOrder.country,
      pendingOrder.city,
      pendingOrder.address,
      pendingOrder.email,
      pendingOrder.phone,
      'ref-1',
    );
    orderRepository.findById.mockResolvedValue(alreadyApproved);

    await expect(useCase.execute(transactionId, validCardDto)).rejects.toThrow(
      ConflictException,
    );
    expect(paymentGateway.processPayment).not.toHaveBeenCalled();
  });

  it('throws BadRequestException for invalid card details', async () => {
    await expect(
      useCase.execute(transactionId, { ...validCardDto, cardNumber: '123' }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      useCase.execute(transactionId, { ...validCardDto, expiry: '13/29' }),
    ).rejects.toThrow(BadRequestException);
  });
});
