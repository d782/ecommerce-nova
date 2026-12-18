import { Test } from '@nestjs/testing';
import { PaginatedResult } from '../../../../../infrastructure/http/api-response.js';
import { ProductsService } from '../../../../application/services/products.service.js';
import { Product } from '../../../../domain/entities/product.entity.js';
import { ProductsController } from './products.controller.js';

describe('ProductsController', () => {
  let controller: ProductsController;
  let service: {
    create: ReturnType<typeof vi.fn>;
    findAll: ReturnType<typeof vi.fn>;
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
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
    service = {
      create: vi.fn(),
      findAll: vi.fn(),
      findOne: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: service }],
    }).compile();

    controller = moduleRef.get(ProductsController);
  });

  it('delegates CRUD operations to ProductsService', async () => {
    service.create.mockResolvedValue(sampleProduct);
    service.findAll.mockResolvedValue({
      items: [sampleProduct],
      total: 25,
      page: 2,
      limit: 10,
    });
    service.findOne.mockResolvedValue(sampleProduct);
    service.update.mockResolvedValue(sampleProduct);
    service.remove.mockResolvedValue(undefined);

    await expect(
      controller.create({
        name: sampleProduct.name,
        units: sampleProduct.units,
        description: sampleProduct.description,
        price: sampleProduct.price,
        imageUrl: sampleProduct.imageUrl,
      }),
    ).resolves.toEqual(sampleProduct);

    const paginated = await controller.findAll('2', '10');
    expect(paginated).toBeInstanceOf(PaginatedResult);
    expect(paginated.data).toEqual([sampleProduct]);
    expect(paginated.meta).toEqual({
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
    expect(service.findAll).toHaveBeenCalledWith(2, 10);

    await expect(controller.findOne(sampleProduct.id)).resolves.toEqual(
      sampleProduct,
    );
    await expect(
      controller.update(sampleProduct.id, { units: 8 }),
    ).resolves.toEqual(sampleProduct);
    await expect(controller.remove(sampleProduct.id)).resolves.toBeUndefined();
  });
});
