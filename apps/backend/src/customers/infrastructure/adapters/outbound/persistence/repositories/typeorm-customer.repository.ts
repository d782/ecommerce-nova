import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import type { Customer } from '../../../../../domain/entities/customer.entity.js';
import type {
  CustomerRepositoryPort,
  UpsertCustomerInput,
} from '../../../../../domain/ports/customer.repository.port.js';
import { CustomerOrmEntity } from '../entities/customer.orm-entity.js';
import { CustomerMapper } from '../mappers/customer.mapper.js';

@Injectable()
export class TypeOrmCustomerRepository implements CustomerRepositoryPort {
  constructor(
    @InjectRepository(CustomerOrmEntity)
    private readonly repository: Repository<CustomerOrmEntity>,
  ) {}

  async findByEmail(email: string): Promise<Customer | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const entity = await this.repository.findOne({
      where: { email: normalizedEmail },
    });
    return entity ? CustomerMapper.toDomain(entity) : null;
  }

  async upsertByEmail(data: UpsertCustomerInput): Promise<Customer> {
    const normalizedEmail = data.email.trim().toLowerCase();
    const existing = await this.repository.findOne({
      where: { email: normalizedEmail },
    });

    if (existing) {
      existing.name = data.name;
      existing.phone = data.phone;
      existing.country = data.country;
      existing.city = data.city;
      existing.address = data.address;
      const updated = await this.repository.save(existing);
      return CustomerMapper.toDomain(updated);
    }

    const created = this.repository.create({
      ...data,
      email: normalizedEmail,
    });
    const saved = await this.repository.save(created);
    return CustomerMapper.toDomain(saved);
  }
}
