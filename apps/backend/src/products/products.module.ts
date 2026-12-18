import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './application/services/products.service.js';
import { PRODUCT_REPOSITORY } from './domain/ports/product.repository.port.js';
import { ProductsController } from './infrastructure/adapters/inbound/http/products.controller.js';
import { ProductOrmEntity } from './infrastructure/adapters/outbound/persistence/entities/product.orm-entity.js';
import { TypeOrmProductRepository } from './infrastructure/adapters/outbound/persistence/repositories/typeorm-product.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([ProductOrmEntity])],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    {
      provide: PRODUCT_REPOSITORY,
      useClass: TypeOrmProductRepository,
    },
  ],
  exports: [ProductsService, PRODUCT_REPOSITORY],
})
export class ProductsModule {}
