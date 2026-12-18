import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Customer } from '../../domain/entities/customer.entity.js';
import {
  CUSTOMER_REPOSITORY,
  type CustomerRepositoryPort,
} from '../../domain/ports/customer.repository.port.js';
import { GetCustomerByEmailUseCase } from './get-customer-by-email.use-case.js';

describe('GetCustomerByEmailUseCase', () => {
  let useCase: GetCustomerByEmailUseCase;
  let repository: {
    findByEmail: ReturnType<typeof vi.fn>;
    upsertByEmail: ReturnType<typeof vi.fn>;
  };

  const sampleCustomer = new Customer(
    '880e8400-e29b-41d4-a716-446655440010',
    'María Gómez',
    'maria@example.com',
    '+57 300 123 4567',
    'Colombia',
    'Medellín',
    'Calle 10 # 43A - 25',
  );

  beforeEach(async () => {
    repository = {
      findByEmail: vi.fn(),
      upsertByEmail: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        GetCustomerByEmailUseCase,
        {
          provide: CUSTOMER_REPOSITORY,
          useValue: repository satisfies CustomerRepositoryPort,
        },
      ],
    }).compile();

    useCase = moduleRef.get(GetCustomerByEmailUseCase);
  });

  it('normalizes email and returns the matching customer', async () => {
    repository.findByEmail.mockResolvedValue(sampleCustomer);

    await expect(useCase.execute('  MARIA@Example.com  ')).resolves.toEqual(
      sampleCustomer,
    );
    expect(repository.findByEmail).toHaveBeenCalledWith('maria@example.com');
  });

  it('throws NotFoundException when customer does not exist', async () => {
    repository.findByEmail.mockResolvedValue(null);

    await expect(useCase.execute('missing@example.com')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('throws BadRequestException for invalid email format', async () => {
    await expect(useCase.execute('not-an-email')).rejects.toThrow(
      BadRequestException,
    );
    expect(repository.findByEmail).not.toHaveBeenCalled();
  });
});
