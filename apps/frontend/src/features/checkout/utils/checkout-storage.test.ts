import type { Product } from '../../products/types/product.types';
import type { CheckoutState } from '../types/checkout.types';
import {
  CHECKOUT_STORAGE_KEY,
  clearPersistedCheckout,
  loadPersistedCheckout,
  savePersistedCheckout,
} from './checkout-storage';

describe('checkout-storage', () => {
  const product: Product = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    name: 'Audífonos Pro',
    units: 5,
    description: 'Inalámbricos',
    price: 100000,
    imageUrl: 'https://example.com/headphones.png',
  };

  const fullState: CheckoutState = {
    isOpen: true,
    selectedProduct: product,
    currentStep: 2,
    stepOneDraft: {
      quantity: 2,
      shipping: {
        country: 'Colombia',
        city: 'Medellín',
        address: 'Calle 10 # 43A - 25',
        email: 'maria@example.com',
        phone: '+57 300 123 4567',
      },
      acceptedPolicies: true,
      acceptedPersonalData: true,
    },
    stepOneData: {
      quantity: 2,
      card: {
        cardNumber: '4532015112830366',
        cardHolder: 'María Gómez',
        expiry: '08/29',
        cvc: '987',
        brand: 'visa',
      },
      shipping: {
        country: 'Colombia',
        city: 'Medellín',
        address: 'Calle 10 # 43A - 25',
        email: 'maria@example.com',
        phone: '+57 300 123 4567',
      },
      acceptanceToken: 'acc-secret-token',
      acceptedPolicies: true,
      acceptedPersonalData: true,
    },
    idempotencyKey: 'idem-abc-123',
    activeTransactionId: null,
    acceptanceTokens: null,
    acceptanceStatus: 'idle',
    acceptanceError: null,
    paymentStatus: 'idle',
    paymentError: null,
    recoveryStatus: 'idle',
    transactionResult: null,
  };

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists progress without ever storing credit card fields (PCI-safe)', () => {
    savePersistedCheckout(fullState);

    const raw = window.localStorage.getItem(CHECKOUT_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(raw).not.toContain('4532015112830366');
    expect(raw).not.toContain('987');
    expect(raw).not.toContain('08/29');

    const loaded = loadPersistedCheckout();
    expect(loaded).toEqual({
      isOpen: true,
      selectedProduct: product,
      currentStep: 2,
      idempotencyKey: 'idem-abc-123',
      stepOneDraft: fullState.stepOneDraft,
      activeTransactionId: null,
      transactionResult: null,
    });
  });

  it('clears storage when checkout is closed', () => {
    savePersistedCheckout(fullState);
    savePersistedCheckout({ ...fullState, isOpen: false });

    expect(window.localStorage.getItem(CHECKOUT_STORAGE_KEY)).toBeNull();
    expect(loadPersistedCheckout()).toBeNull();
  });

  it('returns null gracefully on corrupted JSON and supports clearPersistedCheckout', () => {
    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, '{invalid-json');
    expect(loadPersistedCheckout()).toBeNull();

    savePersistedCheckout(fullState);
    clearPersistedCheckout();
    expect(loadPersistedCheckout()).toBeNull();
  });
});
