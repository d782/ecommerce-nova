import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomersModule } from '../customers/customers.module.js';
import { ProductsModule } from '../products/products.module.js';
import { CompleteTransactionUseCase } from './application/use-cases/complete-transaction.use-case.js';
import { CreateTransactionUseCase } from './application/use-cases/create-transaction.use-case.js';
import { GetAcceptanceTokensUseCase } from './application/use-cases/get-acceptance-tokens.use-case.js';
import { GetTransactionByIdUseCase } from './application/use-cases/get-transaction-by-id.use-case.js';
import { ORDER_REPOSITORY } from './domain/ports/order.repository.port.js';
import { PAYMENT_GATEWAY } from './domain/ports/payment-gateway.port.js';
import { OrdersController } from './infrastructure/adapters/inbound/http/orders.controller.js';
import { PaymentsController } from './infrastructure/adapters/inbound/http/payments.controller.js';
import { ExternalPaymentGateway } from './infrastructure/adapters/outbound/payment/external-payment.gateway.js';
import { DeliveryOrmEntity } from './infrastructure/adapters/outbound/persistence/entities/delivery.orm-entity.js';
import { OrderOrmEntity } from './infrastructure/adapters/outbound/persistence/entities/order.orm-entity.js';
import { TypeOrmOrderRepository } from './infrastructure/adapters/outbound/persistence/repositories/typeorm-order.repository.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([OrderOrmEntity, DeliveryOrmEntity]),
    ProductsModule,
    CustomersModule,
  ],
  controllers: [OrdersController, PaymentsController],
  providers: [
    CreateTransactionUseCase,
    CompleteTransactionUseCase,
    GetTransactionByIdUseCase,
    GetAcceptanceTokensUseCase,
    {
      provide: ORDER_REPOSITORY,
      useClass: TypeOrmOrderRepository,
    },
    {
      provide: PAYMENT_GATEWAY,
      useClass: ExternalPaymentGateway,
    },
  ],
  exports: [
    CreateTransactionUseCase,
    CompleteTransactionUseCase,
    GetTransactionByIdUseCase,
    GetAcceptanceTokensUseCase,
    ORDER_REPOSITORY,
    PAYMENT_GATEWAY,
  ],
})
export class OrdersModule {}
