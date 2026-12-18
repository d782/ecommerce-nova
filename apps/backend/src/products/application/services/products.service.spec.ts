import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Product } from '../../domain/entities/product.entity.js';
import {
  PRODUCT_REPOSITORY,
  type ProductRepositoryPort,
} from '../../domain/ports/product.repository.port.js';
import { ProductsService } from './products.service.js';

describe('ProductsService', () => {
  let service: ProductsService;
  let repository: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  const sampleProduct = new Product(
    '550e8400-e29b-41d4-a716-446655440000',
    'Audífonos',
    10,
    'Audífonos inalámbricos',
    150000,
    'https://example.com/headphones.png',
  );

  beforeEach(async () => {
    repository = {
      create: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        ProductsService,
        {
          provide: PRODUCT_REPOSITORY,
          useValue: repository satisfies ProductRepositoryPort,
        },
      ],
    }).compile();

    service = moduleRef.get(ProductsService);
  });

  it('creates a product with valid fields', async () => {
    repository.create.mockResolvedValue(sampleProduct);

    const result = await service.create({
      name: '  Audífonos  ',
      units: 10,
      description: 'Audífonos inalámbricos',
      price: 150000,
      imageUrl: 'https://example.com/headphones.png',
    });

    expect(result).toEqual(sampleProduct);
    expect(repository.create).toHaveBeenCalledWith({
      name: 'Audífonos',
      units: 10,
      description: 'Audífonos inalámbricos',
      price: 150000,
      imageUrl: 'https://example.com/headphones.png',
    });
  });

  it('rejects invalid imageUrl on create', async () => {
    await expect(
      service.create({
        name: 'Audífonos',
        units: 10,
        description: 'Audífonos inalámbricos',
        price: 150000,
        imageUrl: 'not-a-url',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns paginated products with default page and limit', async () => {
    repository.findAll.mockResolvedValue({ items: [sampleProduct], total: 1 });

    await expect(service.findAll()).resolves.toEqual({
      items: [sampleProduct],
      total: 1,
      page: 1,
      limit: 10,
    });
    expect(repository.findAll).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });

  it('returns paginated products with custom page and limit', async () => {
    repository.findAll.mockResolvedValue({ items: [sampleProduct], total: 15 });

    await expect(service.findAll(2, 5)).resolves.toEqual({
      items: [sampleProduct],
      total: 15,
      page: 2,
      limit: 5,
    });
    expect(repository.findAll).toHaveBeenCalledWith({ page: 2, limit: 5 });
  });

  it('rejects invalid pagination params', async () => {
    await expect(service.findAll(0, 10)).rejects.toThrow(BadRequestException);
    await expect(service.findAll(1, 0)).rejects.toThrow(BadRequestException);
    await expect(service.findAll(1, 101)).rejects.toThrow(BadRequestException);
    await expect(service.findAll(Number.NaN, 10)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws NotFoundException when product does not exist', async () => {
    repository.findById.mockResolvedValue(null);
    await expect(service.findOne(sampleProduct.id)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('updates an existing product', async () => {
    const updated = new Product(
      sampleProduct.id,
      sampleProduct.name,
      5,
      sampleProduct.description,
      sampleProduct.price,
      sampleProduct.imageUrl,
    );
    repository.update.mockResolvedValue(updated);

    await expect(service.update(sampleProduct.id, { units: 5 })).resolves.toEqual(
      updated,
    );
  });

  it('removes an existing product', async () => {
    repository.delete.mockResolvedValue(true);
    await expect(service.remove(sampleProduct.id)).resolves.toBeUndefined();
  });

  it('throws NotFoundException when removing non-existent product', async () => {
    repository.delete.mockResolvedValue(false);
    await expect(service.remove(sampleProduct.id)).rejects.toThrow(
      NotFoundException,
    );
  });
});
