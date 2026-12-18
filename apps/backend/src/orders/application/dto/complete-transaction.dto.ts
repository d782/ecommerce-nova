export class CompleteTransactionDto {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvc: string;
  acceptanceToken?: string;
  installments?: number;
}
