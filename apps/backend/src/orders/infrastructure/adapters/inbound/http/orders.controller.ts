import {
  Body,
  Controller,
  Get,
  Headers,
  Ip,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { RATE_LIMIT_PRESETS } from '../../../../../infrastructure/http/rate-limit.config.js';
import { RequestTimeout } from '../../../../../infrastructure/http/request-timeout.decorator.js';
import { ResponseMessage } from '../../../../../infrastructure/http/response-message.decorator.js';
import { CompleteTransactionDto } from '../../../../application/dto/complete-transaction.dto.js';
import { CreateTransactionDto } from '../../../../application/dto/create-transaction.dto.js';
import { CompleteTransactionUseCase } from '../../../../application/use-cases/complete-transaction.use-case.js';
import { CreateTransactionUseCase } from '../../../../application/use-cases/create-transaction.use-case.js';
import { GetTransactionByIdUseCase } from '../../../../application/use-cases/get-transaction-by-id.use-case.js';
import type { Order } from '../../../../domain/entities/order.entity.js';
import type { CompleteTransactionPersistenceResult } from '../../../../domain/ports/order.repository.port.js';

@Controller('transactions')
export class OrdersController {
  constructor(
    private readonly createTransactionUseCase: CreateTransactionUseCase,
    private readonly completeTransactionUseCase: CompleteTransactionUseCase,
    private readonly getTransactionByIdUseCase: GetTransactionByIdUseCase,
  ) {}

  @Post()
  @Throttle(RATE_LIMIT_PRESETS.PAYMENT_TRANSACTION)
  @ResponseMessage('Transaction created successfully')
  create(
    @Body() dto: CreateTransactionDto,
    @Headers('idempotency-key') idempotencyKey?: string,
  ): Promise<Order> {
    return this.createTransactionUseCase.execute(dto, idempotencyKey);
  }

  @Get(':id')
  @Throttle(RATE_LIMIT_PRESETS.PAYMENT_READ)
  @ResponseMessage('Transaction retrieved successfully')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CompleteTransactionPersistenceResult> {
    return this.getTransactionByIdUseCase.execute(id);
  }

  @Patch(':id')
  @Throttle(RATE_LIMIT_PRESETS.PAYMENT_TRANSACTION)
  @RequestTimeout(45_000)
  @ResponseMessage('Transaction processed successfully')
  complete(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CompleteTransactionDto,
    @Ip() ip?: string,
  ): Promise<CompleteTransactionPersistenceResult> {
    return this.completeTransactionUseCase.execute(id, dto, ip);
  }
}
