import { configureStore } from '@reduxjs/toolkit';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { transactionsService } from '../../checkout/services/transactions.service';
import { checkoutReducer } from '../../checkout/store/checkout.slice';
import { productsService } from '../../products/services/products.service';
import { productsReducer } from '../../products/store/products.slice';
import type { Product } from '../../products/types/product.types';
import { HomePage } from './HomePage';

vi.mock('../../products/services/products.service', () => ({
  productsService: {
    getAll: vi.fn(),
  },
}));

vi.mock('../../checkout/services/transactions.service', () => ({
  transactionsService: {
    getAcceptanceTokens: vi.fn(),
    create: vi.fn(),
    getById: vi.fn(),
    complete: vi.fn(),
  },
}));

describe('HomePage', () => {
  const sampleProduct: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'PC Lenovo Idea Pad 20',
    units: 10,
    description: 'Computador portátil ligero',
    price: 2600000,
    imageUrl: 'https://example.com/lenovo.png',
  };

  const createTestStore = () =>
    configureStore({
      reducer: {
        products: productsReducer,
        checkout: checkoutReducer,
      },
    });

  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('scrollTo', vi.fn());
    vi.mocked(transactionsService.getAcceptanceTokens).mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        endUserPolicy: {
          acceptanceToken: 'tok-1',
          permalink: 'https://cdn.example.com/terms.pdf',
          type: 'END_USER_POLICY',
        },
        personalDataAuth: {
          acceptanceToken: 'tok-2',
          permalink: 'https://cdn.example.com/privacy.pdf',
          type: 'PERSONAL_DATA_AUTH',
        },
      },
      meta: null,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads products on mount, renders header/footer/catalog, and opens checkout modal on CTA click', async () => {
    vi.mocked(productsService.getAll).mockResolvedValue({
      success: true,
      message: 'Products retrieved successfully',
      data: [sampleProduct],
      meta: { page: 1, limit: 8, total: 1, totalPages: 1 },
    });

    render(
      <Provider store={createTestStore()}>
        <HomePage />
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText('PC Lenovo Idea Pad 20')).toBeInTheDocument();
    });

    expect(screen.getAllByText('Nova Store').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('producto disponible')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /Pagar con tarjeta de credito/i }),
    );

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  it('shows error state and retries loading products when clicking Reintentar', async () => {
    vi.mocked(productsService.getAll)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        data: [sampleProduct],
        meta: { page: 1, limit: 8, total: 1, totalPages: 1 },
      });

    render(
      <Provider store={createTestStore()}>
        <HomePage />
      </Provider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText('No pudimos cargar el catálogo'),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Reintentar/i }));

    await waitFor(() => {
      expect(screen.getByText('PC Lenovo Idea Pad 20')).toBeInTheDocument();
    });
    expect(productsService.getAll).toHaveBeenCalledTimes(2);
  });
});
