import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { Product } from '../../../../../domain/entities/product.entity.js';
import type {
  CreateProductInput,
  PaginatedProducts,
  PaginationQuery,
  ProductRepositoryPort,
  UpdateProductInput,
} from '../../../../../domain/ports/product.repository.port.js';
import { ProductOrmEntity } from '../entities/product.orm-entity.js';
import { ProductMapper } from '../mappers/product.mapper.js';

@Injectable()
export class TypeOrmProductRepository implements ProductRepositoryPort {
  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly repository: Repository<ProductOrmEntity>,
  ) {}

  async create(data: CreateProductInput): Promise<Product> {
    const entity = this.repository.create({
      name: data.name,
      units: data.units,
      description: data.description,
      price: data.price.toFixed(2),
      imageUrl: data.imageUrl,
    });
    const saved = await this.repository.save(entity);
    return ProductMapper.toDomain(saved);
  }

  async findAll({ page, limit }: PaginationQuery): Promise<PaginatedProducts> {
    const [entities, total] = await this.repository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { id: 'ASC' },
    });

    return {
      items: entities.map((entity) => ProductMapper.toDomain(entity)),
      total,
    };
  }

  async findById(id: string): Promise<Product | null> {
    const entity = await this.repository.findOne({ where: { id } });
    return entity ? ProductMapper.toDomain(entity) : null;
  }

  async update(id: string, data: UpdateProductInput): Promise<Product | null> {
    const existing = await this.repository.findOne({ where: { id } });
    if (!existing) {
      return null;
    }

    if (data.name !== undefined) existing.name = data.name;
    if (data.units !== undefined) existing.units = data.units;
    if (data.description !== undefined) existing.description = data.description;
    if (data.price !== undefined) existing.price = data.price.toFixed(2);
    if (data.imageUrl !== undefined) existing.imageUrl = data.imageUrl;

    const saved = await this.repository.save(existing);
    return ProductMapper.toDomain(saved);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete({ id });
    return (result.affected ?? 0) > 0;
  }
}
