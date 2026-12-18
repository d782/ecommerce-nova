import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  BASE_FEE,
  DELIVERY_FEE,
} from '../../domain/constants/order-fees.constants.js';
import type { Order } from '../../domain/entities/order.entity.js';
import {
  ORDER_REPOSITORY,
  type OrderRepositoryPort,
} from '../../domain/ports/order.repository.port.js';
import type { CreateTransactionDto } from '../dto/create-transaction.dto.js';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class CreateTransactionUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orderRepository: OrderRepositoryPort,
  ) {}

  execute(
    dto: CreateTransactionDto,
    idempotencyKey?: string,
  ): Promise<Order> {
    const normalizedKey = idempotencyKey?.trim();
    if (!normalizedKey || normalizedKey.length > 255) {
      throw new BadRequestException(
        'Idempotency-Key header is required (1 to 255 characters)',
      );
    }

    this.validateInput(dto);

    return this.orderRepository.createWithStockReservation({
      idempotencyKey: normalizedKey,
      productId: dto.productId,
      quantity: dto.quantity,
      baseFee: BASE_FEE,
      deliveryFee: DELIVERY_FEE,
      name: dto.name.trim(),
      country: dto.country.trim(),
      city: dto.city.trim(),
      address: dto.address.trim(),
      email: dto.email.trim(),
      phone: dto.phone.trim(),
    });
  }

  private validateInput(dto: CreateTransactionDto): void {
    if (typeof dto.productId !== 'string' || !UUID_REGEX.test(dto.productId)) {
      throw new BadRequestException('productId must be a valid UUID');
    }

    if (
      typeof dto.quantity !== 'number' ||
      !Number.isInteger(dto.quantity) ||
      dto.quantity < 1
    ) {
      throw new BadRequestException('quantity must be a positive integer');
    }

    if (typeof dto.name !== 'string' || dto.name.trim().length === 0) {
      throw new BadRequestException('name must be a non-empty string');
    }

    if (typeof dto.country !== 'string' || dto.country.trim().length === 0) {
      throw new BadRequestException('country must be a non-empty string');
    }

    if (typeof dto.city !== 'string' || dto.city.trim().length === 0) {
      throw new BadRequestException('city must be a non-empty string');
    }

    if (typeof dto.address !== 'string' || dto.address.trim().length === 0) {
      throw new BadRequestException('address must be a non-empty string');
    }

    if (typeof dto.email !== 'string' || !EMAIL_REGEX.test(dto.email.trim())) {
      throw new BadRequestException('email must be a valid email address');
    }

    const phoneDigits =
      typeof dto.phone === 'string' ? dto.phone.replace(/\D/g, '') : '';
    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      throw new BadRequestException('phone must contain between 7 and 15 digits');
    }
  }
}
