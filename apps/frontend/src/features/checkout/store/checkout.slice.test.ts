import { configureStore } from '@reduxjs/toolkit';
import type { Product } from '../../products/types/product.types';
import { transactionsService } from '../services/transactions.service';
import type {
  CheckoutStepOneData,
  OrderTransaction,
} from '../types/checkout.types';
import {
  checkoutReducer,
  createInitialCheckoutState,
  fetchAcceptanceTokens,
  fetchTransactionById,
  openCheckout,
  saveStepOneAndContinue,
  submitCheckoutPayment,
} from './checkout.slice';
import { CHECKOUT_STORAGE_KEY } from '../utils/checkout-storage';

vi.mock('../services/transactions.service', () => ({
  transactionsService: {
    getAcceptanceTokens: vi.fn(),
    create: vi.fn(),
    getById: vi.fn(),
    complete: vi.fn(),
  },
}));

describe('checkoutSlice', () => {
  const sampleProduct: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos',
    units: 5,
    description: 'Inalámbricos',
    price: 100000,
    imageUrl: 'https://example.com/headphones.png',
  };

  const stepOneData: CheckoutStepOneData = {
    quantity: 2,
    card: {
      cardNumber: '4532015112830366',
      cardHolder: 'María Gómez',
      expiry: '08/29',
      cvc: '123',
      brand: 'visa',
    },
    shipping: {
      country: 'Colombia',
      city: 'Medellín',
      address: 'Calle 10 # 43A - 25',
      email: 'maria@example.com',
      phone: '+57 300 123 4567',
    },
    acceptanceToken: 'acc-token-1',
    acceptedPolicies: true,
    acceptedPersonalData: true,
  };

  const pendingOrder: OrderTransaction = {
    transactionId: '660e8400-e29b-41d4-a716-446655440001',
    productId: sampleProduct.id,
    quantity: 2,
    productAmount: 200000,
    baseFee: 5000,
    deliveryFee: 3000,
    totalAmount: 208000,
    status: 'PENDING',
    name: 'María Gómez',
    country: 'Colombia',
    city: 'Medellín',
    address: 'Calle 10 # 43A - 25',
    email: 'maria@example.com',
    phone: '+57 300 123 4567',
    paymentReference: null,
    externalTransactionId: null,
    idempotencyKey: 'idem-1',
  };

  afterEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  it('generates Idempotency-Key on open, preserves it when quantity stays same, and regenerates when quantity changes', () => {
    const store = configureStore({ reducer: { checkout: checkoutReducer } });

    store.dispatch(openCheckout(sampleProduct));
    const initialKey = store.getState().checkout.idempotencyKey;
    expect(initialKey).toBeTruthy();

    store.dispatch(saveStepOneAndContinue(stepOneData));
    expect(store.getState().checkout.idempotencyKey).toBe(initialKey);
    expect(store.getState().checkout.currentStep).toBe(2);

    store.dispatch(saveStepOneAndContinue({ ...stepOneData, quantity: 3 }));
    const nextKey = store.getState().checkout.idempotencyKey;
    expect(nextKey).toBeTruthy();
    expect(nextKey).not.toBe(initialKey);
  });

  it('loads acceptance tokens via fetchAcceptanceTokens', async () => {
    const tokens = {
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
    };
    vi.mocked(transactionsService.getAcceptanceTokens).mockResolvedValue({
      success: true,
      message: 'OK',
      data: tokens,
      meta: null,
    });

    const store = configureStore({ reducer: { checkout: checkoutReducer } });
    await store.dispatch(fetchAcceptanceTokens());

    expect(store.getState().checkout.acceptanceStatus).toBe('succeeded');
    expect(store.getState().checkout.acceptanceTokens).toEqual(tokens);
  });

  it('chains POST /transactions (with Idempotency-Key) and PATCH /transactions/:id and advances to step 3', async () => {
    const approvedOrder: OrderTransaction = {
      ...pendingOrder,
      status: 'APPROVED',
      paymentReference: pendingOrder.transactionId,
      externalTransactionId: 'ext-tx-99',
    };

    vi.mocked(transactionsService.create).mockResolvedValue({
      success: true,
      message: 'Created',
      data: pendingOrder,
      meta: null,
    });
    vi.mocked(transactionsService.complete).mockResolvedValue({
      success: true,
      message: 'Processed',
      data: { order: approvedOrder, delivery: null },
      meta: null,
    });

    const store = configureStore({ reducer: { checkout: checkoutReducer } });
    await store.dispatch(
      submitCheckoutPayment({
        product: sampleProduct,
        stepOneData,
        idempotencyKey: 'idem-1',
      }),
    );

    expect(transactionsService.create).toHaveBeenCalledWith(
      expect.objectContaining({ productId: sampleProduct.id, quantity: 2 }),
      'idem-1',
      expect.any(AbortSignal),
    );
    expect(transactionsService.complete).toHaveBeenCalledWith(
      pendingOrder.transactionId,
      expect.objectContaining({
        cardNumber: stepOneData.card.cardNumber,
        acceptanceToken: 'acc-token-1',
      }),
      expect.any(AbortSignal),
    );
    expect(store.getState().checkout.currentStep).toBe(3);
    expect(store.getState().checkout.transactionResult?.order.status).toBe(
      'APPROVED',
    );
  });

  it('skips PATCH /transactions/:id when idempotent POST returns an already finalized order', async () => {
    const alreadyApproved: OrderTransaction = {
      ...pendingOrder,
      status: 'APPROVED',
    };

    vi.mocked(transactionsService.create).mockResolvedValue({
      success: true,
      message: 'Created',
      data: alreadyApproved,
      meta: null,
    });

    const store = configureStore({ reducer: { checkout: checkoutReducer } });
    await store.dispatch(
      submitCheckoutPayment({
        product: sampleProduct,
        stepOneData,
        idempotencyKey: 'idem-1',
      }),
    );

    expect(transactionsService.complete).not.toHaveBeenCalled();
    expect(store.getState().checkout.currentStep).toBe(3);
  });

  it('hydrates persisted step 1/2/3 progress on refresh without restoring card details', () => {
    window.localStorage.setItem(
      CHECKOUT_STORAGE_KEY,
      JSON.stringify({
        isOpen: true,
        selectedProduct: sampleProduct,
        currentStep: 2,
        idempotencyKey: 'persisted-idem-key',
        stepOneDraft: {
          quantity: 2,
          shipping: stepOneData.shipping,
          acceptedPolicies: true,
          acceptedPersonalData: true,
        },
        activeTransactionId: pendingOrder.transactionId,
        transactionResult: null,
      }),
    );

    const hydrated = createInitialCheckoutState();

    expect(hydrated.isOpen).toBe(true);
    expect(hydrated.currentStep).toBe(2);
    expect(hydrated.idempotencyKey).toBe('persisted-idem-key');
    expect(hydrated.stepOneDraft?.shipping.city).toBe('Medellín');
    expect(hydrated.stepOneData).toBeNull();
    expect(hydrated.activeTransactionId).toBe(pendingOrder.transactionId);
  });

  it('recovers finalized transaction via fetchTransactionById and moves to step 3', async () => {
    const approvedOrder: OrderTransaction = {
      ...pendingOrder,
      status: 'APPROVED',
      externalTransactionId: 'ext-recovered-1',
    };
    vi.mocked(transactionsService.getById).mockResolvedValue({
      success: true,
      message: 'Retrieved',
      data: { order: approvedOrder, delivery: null },
      meta: null,
    });

    const store = configureStore({ reducer: { checkout: checkoutReducer } });
    await store.dispatch(fetchTransactionById(pendingOrder.transactionId));

    const state = store.getState().checkout;
    expect(state.recoveryStatus).toBe('succeeded');
    expect(state.currentStep).toBe(3);
    expect(state.transactionResult?.order.externalTransactionId).toBe(
      'ext-recovered-1',
    );
  });
});
