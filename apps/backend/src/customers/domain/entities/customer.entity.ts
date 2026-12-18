export class Customer {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly email: string,
    public readonly phone: string,
    public readonly country: string,
    public readonly city: string,
    public readonly address: string,
  ) {}
}
