import { httpRequest } from '../../../shared/api/http-client';
import type { Product } from '../types/product.types';
import { productsService } from './products.service';

vi.mock('../../../shared/api/http-client', () => ({
  httpRequest: vi.fn(),
}));

describe('productsService', () => {
  const sampleProduct: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos Pro',
    units: 10,
    description: 'Inalámbricos',
    price: 150000,
    imageUrl: 'https://example.com/headphones.png',
  };

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('calls GET /products with pagination query params and signal', async () => {
    const controller = new AbortController();
    vi.mocked(httpRequest).mockResolvedValue({
      success: true,
      message: 'OK',
      data: [sampleProduct],
      meta: { page: 2, limit: 8, total: 10, totalPages: 2 },
    });

    const result = await productsService.getAll(
      { page: 2, limit: 8 },
      controller.signal,
    );

    expect(result.data).toEqual([sampleProduct]);
    expect(httpRequest).toHaveBeenCalledWith('/products', {
      query: { page: 2, limit: 8 },
      signal: controller.signal,
    });
  });

  it('calls GET /products/:id', async () => {
    vi.mocked(httpRequest).mockResolvedValue({
      success: true,
      message: 'OK',
      data: sampleProduct,
      meta: null,
    });

    const result = await productsService.getById(sampleProduct.id);

    expect(result.data).toEqual(sampleProduct);
    expect(httpRequest).toHaveBeenCalledWith(`/products/${sampleProduct.id}`, {
      signal: undefined,
    });
  });

  it('calls POST /products with payload', async () => {
    const payload = {
      name: sampleProduct.name,
      units: sampleProduct.units,
      description: sampleProduct.description,
      price: sampleProduct.price,
      imageUrl: sampleProduct.imageUrl,
    };
    vi.mocked(httpRequest).mockResolvedValue({
      success: true,
      message: 'Created',
      data: sampleProduct,
      meta: null,
    });

    const result = await productsService.create(payload);

    expect(result.data).toEqual(sampleProduct);
    expect(httpRequest).toHaveBeenCalledWith('/products', {
      method: 'POST',
      body: payload,
      signal: undefined,
    });
  });

  it('calls PATCH /products/:id with partial payload', async () => {
    vi.mocked(httpRequest).mockResolvedValue({
      success: true,
      message: 'Updated',
      data: { ...sampleProduct, units: 5 },
      meta: null,
    });

    const result = await productsService.update(sampleProduct.id, { units: 5 });

    expect(result.data.units).toBe(5);
    expect(httpRequest).toHaveBeenCalledWith(`/products/${sampleProduct.id}`, {
      method: 'PATCH',
      body: { units: 5 },
      signal: undefined,
    });
  });

  it('calls DELETE /products/:id', async () => {
    vi.mocked(httpRequest).mockResolvedValue({
      success: true,
      message: 'Deleted',
      data: null,
      meta: null,
    });

    const result = await productsService.remove(sampleProduct.id);

    expect(result.data).toBeNull();
    expect(httpRequest).toHaveBeenCalledWith(`/products/${sampleProduct.id}`, {
      method: 'DELETE',
      signal: undefined,
    });
  });
});
