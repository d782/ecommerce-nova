import type { Product } from '../../products/types/product.types';
import type {
  CheckoutState,
  CheckoutStep,
  CheckoutStepOneDraft,
  CompleteTransactionResult,
} from '../types/checkout.types';

export const CHECKOUT_STORAGE_KEY = 'nova_store_checkout_v1';

export interface PersistedCheckoutSnapshot {
  isOpen: boolean;
  selectedProduct: Product;
  currentStep: CheckoutStep;
  idempotencyKey: string | null;
  stepOneDraft: CheckoutStepOneDraft | null;
  activeTransactionId: string | null;
  transactionResult: CompleteTransactionResult | null;
}

export function loadPersistedCheckout(): PersistedCheckoutSnapshot | null {
  try {
    const raw = window.localStorage.getItem(CHECKOUT_STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedCheckoutSnapshot>;
    if (
      !parsed ||
      parsed.isOpen !== true ||
      !parsed.selectedProduct ||
      typeof parsed.selectedProduct.id !== 'string' ||
      (parsed.currentStep !== 1 &&
        parsed.currentStep !== 2 &&
        parsed.currentStep !== 3)
    ) {
      return null;
    }

    return {
      isOpen: true,
      selectedProduct: parsed.selectedProduct,
      currentStep: parsed.currentStep,
      idempotencyKey:
        typeof parsed.idempotencyKey === 'string'
          ? parsed.idempotencyKey
          : null,
      stepOneDraft: parsed.stepOneDraft ?? null,
      activeTransactionId:
        typeof parsed.activeTransactionId === 'string'
          ? parsed.activeTransactionId
          : null,
      transactionResult: parsed.transactionResult ?? null,
    };
  } catch {
    return null;
  }
}

export function savePersistedCheckout(state: CheckoutState): void {
  try {
    if (!state.isOpen || !state.selectedProduct) {
      window.localStorage.removeItem(CHECKOUT_STORAGE_KEY);
      return;
    }

    // Por seguridad (PCI), nunca se persisten cardNumber, cardHolder, expiry ni cvc
    const snapshot: PersistedCheckoutSnapshot = {
      isOpen: true,
      selectedProduct: state.selectedProduct,
      currentStep: state.currentStep,
      idempotencyKey: state.idempotencyKey,
      stepOneDraft: state.stepOneDraft,
      activeTransactionId: state.activeTransactionId,
      transactionResult: state.transactionResult,
    };

    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

export function clearPersistedCheckout(): void {
  try {
    window.localStorage.removeItem(CHECKOUT_STORAGE_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }
}
