export interface Product {
  id: string;
  name: string;
  units: number;
  description: string;
  price: number;
  imageUrl: string;
}

export type CreateProductPayload = Omit<Product, 'id'>;
export type UpdateProductPayload = Partial<CreateProductPayload>;
