import type { Product } from '../entities/product.entity.js';

export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');

export type CreateProductInput = Omit<Product, 'id'>;
export type UpdateProductInput = Partial<CreateProductInput>;

export interface PaginationQuery {
  page: number;
  limit: number;
}

export interface PaginatedProducts {
  items: Product[];
  total: number;
}

export interface ProductRepositoryPort {
  create(data: CreateProductInput): Promise<Product>;
  findAll(query: PaginationQuery): Promise<PaginatedProducts>;
  findById(id: string): Promise<Product | null>;
  update(id: string, data: UpdateProductInput): Promise<Product | null>;
  delete(id: string): Promise<boolean>;
}
