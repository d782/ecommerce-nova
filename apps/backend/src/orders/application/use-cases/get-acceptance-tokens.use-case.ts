import { Inject, Injectable } from '@nestjs/common';
import {
  PAYMENT_GATEWAY,
  type AcceptanceTokens,
  type PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port.js';

@Injectable()
export class GetAcceptanceTokensUseCase {
  constructor(
    @Inject(PAYMENT_GATEWAY)
    private readonly paymentGateway: PaymentGatewayPort,
  ) {}

  execute(): Promise<AcceptanceTokens> {
    return this.paymentGateway.getAcceptanceTokens();
  }
}
