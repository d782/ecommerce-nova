export class Product {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly units: number,
    public readonly description: string,
    public readonly price: number,
    public readonly imageUrl: string,
  ) {}
}
