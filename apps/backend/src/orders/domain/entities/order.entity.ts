export type OrderStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';

export class Order {
  constructor(
    public readonly transactionId: string,
    public readonly productId: string,
    public readonly quantity: number,
    public readonly productAmount: number,
    public readonly baseFee: number,
    public readonly deliveryFee: number,
    public readonly totalAmount: number,
    public readonly status: OrderStatus,
    public readonly name: string,
    public readonly country: string,
    public readonly city: string,
    public readonly address: string,
    public readonly email: string,
    public readonly phone: string,
    public readonly paymentReference: string | null = null,
    public readonly externalTransactionId: string | null = null,
    public readonly idempotencyKey: string | null = null,
    public readonly userId: string | null = null,
  ) {}
}
