import { configureStore } from '@reduxjs/toolkit';
import { productsService } from '../services/products.service';
import type { Product } from '../types/product.types';
import { fetchProducts, productsReducer } from './products.slice';

vi.mock('../services/products.service', () => ({
  productsService: {
    getAll: vi.fn(),
  },
}));

describe('productsSlice', () => {
  const sampleProduct: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos',
    units: 10,
    description: 'Inalámbricos',
    price: 150000,
    imageUrl: 'https://example.com/headphones.png',
  };

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('stores paginated products and meta on fetchProducts fulfilled', async () => {
    vi.mocked(productsService.getAll).mockResolvedValue({
      success: true,
      message: 'Products retrieved successfully',
      data: [sampleProduct],
      meta: { page: 2, limit: 12, total: 15, totalPages: 2 },
    });

    const store = configureStore({ reducer: { products: productsReducer } });
    await store.dispatch(fetchProducts({ page: 2, limit: 12 }));

    const state = store.getState().products;
    expect(state.status).toBe('succeeded');
    expect(state.items).toEqual([sampleProduct]);
    expect(state.meta?.totalPages).toBe(2);
    expect(state.page).toBe(2);
  });

  it('stores error message on fetchProducts rejected', async () => {
    vi.mocked(productsService.getAll).mockRejectedValue(
      new Error('Server unavailable'),
    );

    const store = configureStore({ reducer: { products: productsReducer } });
    await store.dispatch(fetchProducts({ page: 1, limit: 12 }));

    const state = store.getState().products;
    expect(state.status).toBe('failed');
    expect(state.error).toBe('Server unavailable');
  });
});
