import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  ORDER_REPOSITORY,
  type CompleteTransactionPersistenceResult,
  type OrderRepositoryPort,
} from '../../domain/ports/order.repository.port.js';

@Injectable()
export class GetTransactionByIdUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  async execute(
    transactionId: string,
  ): Promise<CompleteTransactionPersistenceResult> {
    const result = await this.orderRepository.findResultById(transactionId);
    if (!result) {
      throw new NotFoundException(
        `Transaction with id "${transactionId}" not found`,
      );
    }
    return result;
  }
}
