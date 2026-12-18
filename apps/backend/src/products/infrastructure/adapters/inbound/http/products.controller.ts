import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PaginatedResult } from '../../../../../infrastructure/http/api-response.js';
import { RATE_LIMIT_PRESETS } from '../../../../../infrastructure/http/rate-limit.config.js';
import { ResponseMessage } from '../../../../../infrastructure/http/response-message.decorator.js';
import { CreateProductDto } from '../../../../application/dto/create-product.dto.js';
import { UpdateProductDto } from '../../../../application/dto/update-product.dto.js';
import { ProductsService } from '../../../../application/services/products.service.js';
import type { Product } from '../../../../domain/entities/product.entity.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  @Throttle(RATE_LIMIT_PRESETS.CATALOG_WRITE)
  @ResponseMessage('Product created successfully')
  create(@Body() createProductDto: CreateProductDto): Promise<Product> {
    return this.productsService.create(createProductDto);
  }

  @Get()
  @ResponseMessage('Products retrieved successfully')
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<PaginatedResult<Product>> {
    const parsedPage =
      page !== undefined && page.trim() !== '' ? Number(page) : undefined;
    const parsedLimit =
      limit !== undefined && limit.trim() !== '' ? Number(limit) : undefined;
    const result = await this.productsService.findAll(parsedPage, parsedLimit);

    return new PaginatedResult(
      result.items,
      result.total,
      result.page,
      result.limit,
    );
  }

  @Get(':id')
  @ResponseMessage('Product retrieved successfully')
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<Product> {
    return this.productsService.findOne(id);
  }

  @Patch(':id')
  @Throttle(RATE_LIMIT_PRESETS.CATALOG_WRITE)
  @ResponseMessage('Product updated successfully')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateProductDto: UpdateProductDto,
  ): Promise<Product> {
    return this.productsService.update(id, updateProductDto);
  }

  @Delete(':id')
  @Throttle(RATE_LIMIT_PRESETS.CATALOG_WRITE)
  @ResponseMessage('Product deleted successfully')
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.productsService.remove(id);
  }
}
