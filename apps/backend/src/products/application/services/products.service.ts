import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Product } from '../../domain/entities/product.entity.js';
import {
  PRODUCT_REPOSITORY,
  type PaginatedProducts,
  type ProductRepositoryPort,
  type UpdateProductInput,
} from '../../domain/ports/product.repository.port.js';
import type { CreateProductDto } from '../dto/create-product.dto.js';
import type { UpdateProductDto } from '../dto/update-product.dto.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

export interface FindAllProductsResult extends PaginatedProducts {
  page: number;
  limit: number;
}

@Injectable()
export class ProductsService {
  constructor(
    @Inject(PRODUCT_REPOSITORY)
    private readonly productRepository: ProductRepositoryPort,
  ) {}

  async create(dto: CreateProductDto): Promise<Product> {
    this.validateFields(dto, true);

    return this.productRepository.create({
      name: dto.name.trim(),
      units: dto.units,
      description: dto.description.trim(),
      price: dto.price,
      imageUrl: dto.imageUrl.trim(),
    });
  }

  async findAll(
    page = DEFAULT_PAGE,
    limit = DEFAULT_LIMIT,
  ): Promise<FindAllProductsResult> {
    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException('page must be a positive integer');
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      throw new BadRequestException(
        `limit must be an integer between 1 and ${MAX_LIMIT}`,
      );
    }

    const { items, total } = await this.productRepository.findAll({
      page,
      limit,
    });

    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with id "${id}" not found`);
    }
    return product;
  }

  async update(id: string, dto: UpdateProductDto): Promise<Product> {
    this.validateFields(dto, false);

    const payload: UpdateProductInput = {
      ...(dto.name !== undefined && { name: dto.name.trim() }),
      ...(dto.units !== undefined && { units: dto.units }),
      ...(dto.description !== undefined && {
        description: dto.description.trim(),
      }),
      ...(dto.price !== undefined && { price: dto.price }),
      ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl.trim() }),
    };

    const updated = await this.productRepository.update(id, payload);
    if (!updated) {
      throw new NotFoundException(`Product with id "${id}" not found`);
    }
    return updated;
  }

  async remove(id: string): Promise<void> {
    const deleted = await this.productRepository.delete(id);
    if (!deleted) {
      throw new NotFoundException(`Product with id "${id}" not found`);
    }
  }

  private validateFields(
    dto: Partial<CreateProductDto>,
    requireAll: boolean,
  ): void {
    if (requireAll || dto.name !== undefined) {
      if (typeof dto.name !== 'string' || dto.name.trim().length === 0) {
        throw new BadRequestException('name must be a non-empty string');
      }
    }

    if (requireAll || dto.units !== undefined) {
      if (
        typeof dto.units !== 'number' ||
        !Number.isInteger(dto.units) ||
        dto.units < 0
      ) {
        throw new BadRequestException('units must be a non-negative integer');
      }
    }

    if (requireAll || dto.description !== undefined) {
      if (
        typeof dto.description !== 'string' ||
        dto.description.trim().length === 0
      ) {
        throw new BadRequestException('description must be a non-empty string');
      }
    }

    if (requireAll || dto.price !== undefined) {
      if (
        typeof dto.price !== 'number' ||
        !Number.isFinite(dto.price) ||
        dto.price < 0
      ) {
        throw new BadRequestException('price must be a non-negative number');
      }
    }

    if (requireAll || dto.imageUrl !== undefined) {
      if (typeof dto.imageUrl !== 'string' || !this.isValidUrl(dto.imageUrl)) {
        throw new BadRequestException('imageUrl must be a valid http(s) URL');
      }
    }
  }

  private isValidUrl(value: string): boolean {
    try {
      const parsed = new URL(value.trim());
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
}
