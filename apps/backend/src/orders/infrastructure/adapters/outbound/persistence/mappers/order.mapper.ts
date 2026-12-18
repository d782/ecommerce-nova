import { Order } from '../../../../../domain/entities/order.entity.js';
import type { OrderOrmEntity } from '../entities/order.orm-entity.js';

export class OrderMapper {
  static toDomain(entity: OrderOrmEntity): Order {
    return new Order(
      entity.transactionId,
      entity.productId,
      entity.quantity,
      Number(entity.productAmount),
      Number(entity.baseFee),
      Number(entity.deliveryFee),
      Number(entity.totalAmount),
      entity.status,
      entity.name,
      entity.country,
      entity.city,
      entity.address,
      entity.email,
      entity.phone,
      entity.paymentReference ?? null,
      entity.externalTransactionId ?? null,
      entity.idempotencyKey ?? null,
      entity.userId ?? null,
    );
  }
}
