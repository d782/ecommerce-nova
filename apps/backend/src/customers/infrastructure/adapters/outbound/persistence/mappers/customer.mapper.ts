import { Customer } from '../../../../../domain/entities/customer.entity.js';
import type { CustomerOrmEntity } from '../entities/customer.orm-entity.js';

export class CustomerMapper {
  static toDomain(entity: CustomerOrmEntity): Customer {
    return new Customer(
      entity.id,
      entity.name,
      entity.email,
      entity.phone,
      entity.country,
      entity.city,
      entity.address,
    );
  }
}
