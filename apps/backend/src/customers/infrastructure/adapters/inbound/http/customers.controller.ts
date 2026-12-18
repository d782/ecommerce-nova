import { Controller, Get, Param } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { RATE_LIMIT_PRESETS } from '../../../../../infrastructure/http/rate-limit.config.js';
import { ResponseMessage } from '../../../../../infrastructure/http/response-message.decorator.js';
import { GetCustomerByEmailUseCase } from '../../../../application/use-cases/get-customer-by-email.use-case.js';
import type { Customer } from '../../../../domain/entities/customer.entity.js';

@Controller('customers')
export class CustomersController {
  constructor(
    private readonly getCustomerByEmailUseCase: GetCustomerByEmailUseCase,
  ) {}

  @Get(':email')
  @Throttle(RATE_LIMIT_PRESETS.CUSTOMER_LOOKUP)
  @ResponseMessage('Customer retrieved successfully')
  findByEmail(@Param('email') email: string): Promise<Customer> {
    return this.getCustomerByEmailUseCase.execute(email);
  }
}
