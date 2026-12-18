import { configureStore } from '@reduxjs/toolkit';
import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { productsReducer } from '../../products/store/products.slice';
import type { Product } from '../../products/types/product.types';
import { transactionsService } from '../services/transactions.service';
import {
  checkoutReducer,
  createInitialCheckoutState,
} from '../store/checkout.slice';
import type { OrderTransaction } from '../types/checkout.types';
import { CHECKOUT_STORAGE_KEY } from '../utils/checkout-storage';
import { CheckoutModal } from './CheckoutModal';

vi.mock('../services/transactions.service', () => ({
  transactionsService: {
    getAcceptanceTokens: vi.fn(),
    create: vi.fn(),
    getById: vi.fn(),
    complete: vi.fn(),
  },
}));

describe('CheckoutModal F5 recovery', () => {
  const product: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos Pro',
    units: 5,
    description: 'Inalámbricos',
    price: 100000,
    imageUrl: 'https://example.com/headphones.png',
  };

  const approvedOrder: OrderTransaction = {
    transactionId: '660e8400-e29b-41d4-a716-446655440001',
    productId: product.id,
    quantity: 1,
    productAmount: 100000,
    baseFee: 5000,
    deliveryFee: 3000,
    totalAmount: 108000,
    status: 'APPROVED',
    name: 'María Gómez',
    country: 'Colombia',
    city: 'Medellín',
    address: 'Calle 10 # 43A - 25',
    email: 'maria@example.com',
    phone: '+57 300 123 4567',
    paymentReference: '660e8400-e29b-41d4-a716-446655440001',
    externalTransactionId: 'ext-recovered-42',
    idempotencyKey: 'idem-1',
  };

  afterEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it('recovers confirmation screen on refresh by querying GET /transactions/:id', async () => {
    window.localStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({
        isOpen: true,
        selectedProduct: product,
        currentStep: 3,
        idempotencyKey: 'idem-1',
        stepOneDraft: null,
        activeTransactionId: approvedOrder.transactionId,
        transactionResult: null,
      }),
    );

    vi.mocked(transactionsService.getAcceptanceTokens).mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        endUserPolicy: {
          acceptanceToken: 't1',
          permalink: 'https://cdn.example.com/terms.pdf',
          type: 'END_USER_POLICY',
        },
        personalDataAuth: {
          acceptanceToken: 't2',
          permalink: 'https://cdn.example.com/privacy.pdf',
          type: 'PERSONAL_DATA_AUTH',
        },
      },
      meta: null,
    });
    vi.mocked(transactionsService.getById).mockResolvedValue({
      success: true,
      message: 'Retrieved',
      data: { order: approvedOrder, delivery: null },
      meta: null,
    });

    const store = configureStore({
      reducer: {
        products: productsReducer,
        checkout: checkoutReducer,
      },
      preloadedState: {
        checkout: createInitialCheckoutState(),
      },
    });

    render(
      <Provider store={store}>
        <CheckoutModal />
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getByText('¡Pago aprobado!')).toBeInTheDocument();
    });

    expect(transactionsService.getById).toHaveBeenCalledWith(
      approvedOrder.transactionId,
      expect.any(AbortSignal),
    );
    expect(screen.getByText('ext-recovered-42')).toBeInTheDocument();
  });
});
