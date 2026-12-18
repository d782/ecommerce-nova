import { Test } from '@nestjs/testing';
import { GetCustomerByEmailUseCase } from '../../../../application/use-cases/get-customer-by-email.use-case.js';
import { Customer } from '../../../../domain/entities/customer.entity.js';
import { CustomersController } from './customers.controller.js';

describe('CustomersController', () => {
  it('delegates GET /customers/:email to GetCustomerByEmailUseCase', async () => {
    const sampleCustomer = new Customer(
      '880e8400-e29b-41d4-a716-446655440010',
      'María Gómez',
      'maria@example.com',
      '+57 300 123 4567',
      'Colombia',
      'Medellín',
      'Calle 10 # 43A - 25',
    );
    const executeMock = vi.fn().mockResolvedValue(sampleCustomer);

    const moduleRef = await Test.createTestingModule({
      controllers: [CustomersController],
      providers: [
        {
          provide: GetCustomerByEmailUseCase,
          useValue: { execute: executeMock },
        },
      ],
    }).compile();

    const controller = moduleRef.get(CustomersController);
    await expect(controller.findByEmail('maria@example.com')).resolves.toEqual(
      sampleCustomer,
    );
    expect(executeMock).toHaveBeenCalledWith('maria@example.com');
  });
});
