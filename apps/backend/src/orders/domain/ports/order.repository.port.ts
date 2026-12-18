import type { Delivery } from '../entities/delivery.entity.js';
import type { Order, OrderStatus } from '../entities/order.entity.js';

export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');

export interface CreateOrderWithReservationInput {
  idempotencyKey: string;
  productId: string;
  quantity: number;
  baseFee: number;
  deliveryFee: number;
  name: string;
  country: string;
  city: string;
  address: string;
  email: string;
  phone: string;
}

export type FinalOrderStatus = Exclude<OrderStatus, 'PENDING'>;

export interface CompleteTransactionPersistenceInput {
  transactionId: string;
  status: FinalOrderStatus;
  paymentReference: string | null;
  externalTransactionId: string | null;
}

export interface CompleteTransactionPersistenceResult {
  order: Order;
  delivery: Delivery | null;
}

export interface OrderRepositoryPort {
  createWithStockReservation(
    data: CreateOrderWithReservationInput,
  ): Promise<Order>;
  findById(transactionId: string): Promise<Order | null>;
  findResultById(
    transactionId: string,
  ): Promise<CompleteTransactionPersistenceResult | null>;
  completeTransaction(
    input: CompleteTransactionPersistenceInput,
  ): Promise<CompleteTransactionPersistenceResult>;
}
