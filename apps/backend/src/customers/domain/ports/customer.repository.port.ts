import type { Customer } from '../entities/customer.entity.js';

export const CUSTOMER_REPOSITORY = Symbol('CUSTOMER_REPOSITORY');

export type UpsertCustomerInput = Omit<Customer, 'id'>;

export interface CustomerRepositoryPort {
  findByEmail(email: string): Promise<Customer | null>;
  upsertByEmail(data: UpsertCustomerInput): Promise<Customer>;
}
