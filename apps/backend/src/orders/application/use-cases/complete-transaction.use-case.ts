import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  ORDER_REPOSITORY,
  type CompleteTransactionPersistenceResult,
  type OrderRepositoryPort,
} from '../../domain/ports/order.repository.port.js';
import {
  PAYMENT_GATEWAY,
  type PaymentGatewayPort,
  type ProcessPaymentResult,
} from '../../domain/ports/payment-gateway.port.js';
import type { CompleteTransactionDto } from '../dto/complete-transaction.dto.js';

const EXPIRY_REGEX = /^(0[1-9]|1[0-2])\/\d{2}$/;

@Injectable()
export class CompleteTransactionUseCase {
  private readonly logger = new Logger(CompleteTransactionUseCase.name);

  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orderRepository: OrderRepositoryPort,
    @Inject(PAYMENT_GATEWAY)
    private readonly paymentGateway: PaymentGatewayPort,
  ) {}

  async execute(
    transactionId: string,
    dto: CompleteTransactionDto,
    clientIp?: string,
  ): Promise<CompleteTransactionPersistenceResult> {
    this.validateInput(dto);

    const existingOrder = await this.orderRepository.findById(transactionId);
    if (!existingOrder) {
      throw new NotFoundException(
        `Transaction with id "${transactionId}" not found`,
      );
    }

    if (existingOrder.status !== 'PENDING') {
      throw new ConflictException(
        `Transaction "${transactionId}" cannot be processed because its status is "${existingOrder.status}"`,
      );
    }

    let paymentResult: ProcessPaymentResult;
    try {
      paymentResult = await this.paymentGateway.processPayment({
        transactionId: existingOrder.transactionId,
        amount: existingOrder.totalAmount,
        customerEmail: existingOrder.email,
        installments: dto.installments ?? 1,
        acceptanceToken: dto.acceptanceToken?.trim(),
        ip: clientIp,
        card: {
          cardNumber: dto.cardNumber.replace(/\D/g, ''),
          cardHolder: dto.cardHolder.trim(),
          expiry: dto.expiry.trim(),
          cvc: dto.cvc.replace(/\D/g, ''),
        },
      });
    } catch (error) {
      this.logger.error(
        `Payment gateway error for transaction ${existingOrder.transactionId}: ${
          error instanceof Error ? error.message : 'Unknown error'
        }`,
      );
      paymentResult = {
        status: 'ERROR',
        paymentReference: null,
        externalTransactionId: null,
      };
    }

    return this.orderRepository.completeTransaction({
      transactionId: existingOrder.transactionId,
      status: paymentResult.status,
      paymentReference: paymentResult.paymentReference,
      externalTransactionId: paymentResult.externalTransactionId,
    });
  }

  private validateInput(dto: CompleteTransactionDto): void {
    const cardDigits =
      typeof dto?.cardNumber === 'string'
        ? dto.cardNumber.replace(/\D/g, '')
        : '';
    if (cardDigits.length < 13 || cardDigits.length > 19) {
      throw new BadRequestException('cardNumber must contain 13 to 19 digits');
    }

    if (typeof dto.cardHolder !== 'string' || dto.cardHolder.trim().length < 3) {
      throw new BadRequestException('cardHolder must be a valid name');
    }

    if (typeof dto.expiry !== 'string' || !EXPIRY_REGEX.test(dto.expiry.trim())) {
      throw new BadRequestException('expiry must use MM/YY format');
    }

    const cvcDigits =
      typeof dto.cvc === 'string' ? dto.cvc.replace(/\D/g, '') : '';
    if (cvcDigits.length < 3 || cvcDigits.length > 4) {
      throw new BadRequestException('cvc must contain 3 or 4 digits');
    }

    if (
      dto.installments !== undefined &&
      (!Number.isInteger(dto.installments) ||
        dto.installments < 1 ||
        dto.installments > 48)
    ) {
      throw new BadRequestException(
        'installments must be an integer between 1 and 48',
      );
    }
  }
}
