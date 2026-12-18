import type { Product } from '../../products/types/product.types';

export type CardBrand = 'visa' | 'mastercard' | 'unknown';

export type CheckoutStep = 1 | 2 | 3;

export type OrderStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';

export interface AcceptanceDocument {
  acceptanceToken: string;
  permalink: string;
  type: string;
}

export interface AcceptanceTokens {
  endUserPolicy: AcceptanceDocument;
  personalDataAuth: AcceptanceDocument;
}

export interface CardFormData {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvc: string;
  brand: CardBrand;
}

export interface ShippingFormData {
  country: string;
  city: string;
  address: string;
  email: string;
  phone: string;
}

export interface CheckoutStepOneDraft {
  quantity: number;
  shipping: ShippingFormData;
  acceptedPolicies: boolean;
  acceptedPersonalData: boolean;
}

export interface CheckoutStepOneData extends CheckoutStepOneDraft {
  card: CardFormData;
  acceptanceToken: string;
}

export interface CreateTransactionPayload {
  productId: string;
  quantity: number;
  name: string;
  country: string;
  city: string;
  address: string;
  email: string;
  phone: string;
}

export interface CompleteTransactionPayload {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvc: string;
  acceptanceToken?: string;
}

export interface OrderTransaction {
  transactionId: string;
  productId: string;
  quantity: number;
  productAmount: number;
  baseFee: number;
  deliveryFee: number;
  totalAmount: number;
  status: OrderStatus;
  name: string;
  country: string;
  city: string;
  address: string;
  email: string;
  phone: string;
  paymentReference: string | null;
  externalTransactionId: string | null;
  idempotencyKey: string | null;
  userId?: string | null;
}

export interface DeliveryInfo {
  id: string;
  transactionId: string;
  productId: string;
  quantity: number;
  name: string;
  country: string;
  city: string;
  address: string;
  email: string;
  phone: string;
  status: 'ASSIGNED';
}

export interface CompleteTransactionResult {
  order: OrderTransaction;
  delivery: DeliveryInfo | null;
}

export interface CheckoutState {
  isOpen: boolean;
  selectedProduct: Product | null;
  currentStep: CheckoutStep;
  stepOneDraft: CheckoutStepOneDraft | null;
  stepOneData: CheckoutStepOneData | null;
  idempotencyKey: string | null;
  activeTransactionId: string | null;
  acceptanceTokens: AcceptanceTokens | null;
  acceptanceStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  acceptanceError: string | null;
  paymentStatus: 'idle' | 'submitting' | 'succeeded' | 'failed';
  paymentError: string | null;
  recoveryStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  transactionResult: CompleteTransactionResult | null;
}
