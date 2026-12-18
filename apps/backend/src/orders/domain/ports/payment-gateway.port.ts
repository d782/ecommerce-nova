import type { FinalOrderStatus } from './order.repository.port.js';

export const PAYMENT_GATEWAY = Symbol('PAYMENT_GATEWAY');

export interface AcceptanceDocument {
  acceptanceToken: string;
  permalink: string;
  type: string;
}

export interface AcceptanceTokens {
  endUserPolicy: AcceptanceDocument;
  personalDataAuth: AcceptanceDocument;
}

export interface PaymentCardInput {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvc: string;
}

export interface TokenizedCard {
  token: string;
  brand: string;
  lastFour: string;
  expMonth: string;
  expYear: string;
  cardHolder: string;
}

export type GatewayTransactionState = FinalOrderStatus | 'PENDING';

export interface GatewayTransaction {
  id: string;
  reference: string;
  status: GatewayTransactionState;
  statusMessage?: string | null;
}

export interface ProcessPaymentInput {
  transactionId: string;
  amount: number;
  customerEmail: string;
  card: PaymentCardInput;
  currency?: string;
  installments?: number;
  acceptanceToken?: string;
  ip?: string;
}

export interface ProcessPaymentResult {
  status: FinalOrderStatus;
  paymentReference: string | null;
  externalTransactionId: string | null;
}

export interface PaymentGatewayPort {
  getAcceptanceTokens(): Promise<AcceptanceTokens>;
  getTokenizationPublicKey(): Promise<string>;
  tokenizeCard(
    card: PaymentCardInput,
    encryptionPublicKey?: string,
  ): Promise<TokenizedCard>;
  getTransactionStatus(externalTransactionId: string): Promise<GatewayTransaction>;
  processPayment(input: ProcessPaymentInput): Promise<ProcessPaymentResult>;
}
