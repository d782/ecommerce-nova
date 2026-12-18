import { Product } from '../../../../../domain/entities/product.entity.js';
import type { ProductOrmEntity } from '../entities/product.orm-entity.js';

export class ProductMapper {
  static toDomain(entity: ProductOrmEntity): Product {
    return new Product(
      entity.id,
      entity.name,
      entity.units,
      entity.description,
      Number(entity.price),
      entity.imageUrl,
    );
  }
}
