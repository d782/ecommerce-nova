export type DeliveryStatus = 'ASSIGNED';

export class Delivery {
  constructor(
    public readonly id: string,
    public readonly transactionId: string,
    public readonly productId: string,
    public readonly quantity: number,
    public readonly name: string,
    public readonly country: string,
    public readonly city: string,
    public readonly address: string,
    public readonly email: string,
    public readonly phone: string,
    public readonly status: DeliveryStatus,
  ) {}
}
