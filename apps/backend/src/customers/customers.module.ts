import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GetCustomerByEmailUseCase } from './application/use-cases/get-customer-by-email.use-case.js';
import { CUSTOMER_REPOSITORY } from './domain/ports/customer.repository.port.js';
import { CustomersController } from './infrastructure/adapters/inbound/http/customers.controller.js';
import { CustomerOrmEntity } from './infrastructure/adapters/outbound/persistence/entities/customer.orm-entity.js';
import { TypeOrmCustomerRepository } from './infrastructure/adapters/outbound/persistence/repositories/typeorm-customer.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([CustomerOrmEntity])],
  controllers: [CustomersController],
  providers: [
    GetCustomerByEmailUseCase,
    {
      provide: CUSTOMER_REPOSITORY,
      useClass: TypeOrmCustomerRepository,
    },
  ],
  exports: [GetCustomerByEmailUseCase, CUSTOMER_REPOSITORY],
})
export class CustomersModule {}
