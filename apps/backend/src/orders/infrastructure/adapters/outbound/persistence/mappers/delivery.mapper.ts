import { Delivery } from '../../../../../domain/entities/delivery.entity.js';
import type { DeliveryOrmEntity } from '../entities/delivery.orm-entity.js';

export class DeliveryMapper {
  static toDomain(entity: DeliveryOrmEntity): Delivery {
    return new Delivery(
      entity.id,
      entity.transactionId,
      entity.productId,
      entity.quantity,
      entity.name,
      entity.country,
      entity.city,
      entity.address,
      entity.email,
      entity.phone,
      entity.status,
    );
  }
}
