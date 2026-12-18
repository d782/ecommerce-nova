import { Test } from '@nestjs/testing';
import { CompleteTransactionUseCase } from '../../../../application/use-cases/complete-transaction.use-case.js';
import { CreateTransactionUseCase } from '../../../../application/use-cases/create-transaction.use-case.js';
import { GetTransactionByIdUseCase } from '../../../../application/use-cases/get-transaction-by-id.use-case.js';
import { Order } from '../../../../domain/entities/order.entity.js';
import { OrdersController } from './orders.controller.js';

describe('OrdersController', () => {
  let controller: OrdersController;
  let createTransactionUseCase: { execute: ReturnType<typeof vi.fn> };
  let completeTransactionUseCase: { execute: ReturnType<typeof vi.fn> };
  let getTransactionByIdUseCase: { execute: ReturnType<typeof vi.fn> };

  const sampleOrder = new Order(
    '660e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440000',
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

  beforeEach(async () => {
    createTransactionUseCase = { execute: vi.fn() };
    completeTransactionUseCase = { execute: vi.fn() };
    getTransactionByIdUseCase = { execute: vi.fn() };

    const moduleRef = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        {
          provide: CreateTransactionUseCase,
          useValue: createTransactionUseCase,
        },
        {
          provide: CompleteTransactionUseCase,
          useValue: completeTransactionUseCase,
        },
        {
          provide: GetTransactionByIdUseCase,
          useValue: getTransactionByIdUseCase,
        },
      ],
    }).compile();

    controller = moduleRef.get(OrdersController);
  });

  it('delegates POST /transactions to CreateTransactionUseCase', async () => {
    createTransactionUseCase.execute.mockResolvedValue(sampleOrder);

    const payload = {
      productId: sampleOrder.productId,
      quantity: sampleOrder.quantity,
      name: sampleOrder.name,
      country: sampleOrder.country,
      city: sampleOrder.city,
      address: sampleOrder.address,
      email: sampleOrder.email,
      phone: sampleOrder.phone,
    };

    await expect(controller.create(payload, 'idem-key-1')).resolves.toEqual(
      sampleOrder,
    );
    expect(createTransactionUseCase.execute).toHaveBeenCalledWith(
      payload,
      'idem-key-1',
    );
  });

  it('delegates GET /transactions/:id to GetTransactionByIdUseCase', async () => {
    const expected = { order: sampleOrder, delivery: null };
    getTransactionByIdUseCase.execute.mockResolvedValue(expected);

    await expect(
      controller.findOne(sampleOrder.transactionId),
    ).resolves.toEqual(expected);
    expect(getTransactionByIdUseCase.execute).toHaveBeenCalledWith(
      sampleOrder.transactionId,
    );
  });

  it('delegates PATCH /transactions/:id to CompleteTransactionUseCase', async () => {
    const completed = { order: sampleOrder, delivery: null };
    completeTransactionUseCase.execute.mockResolvedValue(completed);

    const cardPayload = {
      cardNumber: '4532015112830366',
      cardHolder: 'María Gómez',
      expiry: '08/29',
      cvc: '123',
    };

    await expect(
      controller.complete(sampleOrder.transactionId, cardPayload, '192.168.1.10'),
    ).resolves.toEqual(completed);
    expect(completeTransactionUseCase.execute).toHaveBeenCalledWith(
      sampleOrder.transactionId,
      cardPayload,
      '192.168.1.10',
    );
  });
});
