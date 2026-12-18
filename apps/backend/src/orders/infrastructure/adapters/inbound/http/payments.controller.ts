import { Controller, Get } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { RATE_LIMIT_PRESETS } from '../../../../../infrastructure/http/rate-limit.config.js';
import { ResponseMessage } from '../../../../../infrastructure/http/response-message.decorator.js';
import { GetAcceptanceTokensUseCase } from '../../../../application/use-cases/get-acceptance-tokens.use-case.js';
import type { AcceptanceTokens } from '../../../../domain/ports/payment-gateway.port.js';

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly getAcceptanceTokensUseCase: GetAcceptanceTokensUseCase,
  ) {}

  @Get('acceptance-tokens')
  @Throttle(RATE_LIMIT_PRESETS.PAYMENT_READ)
  @ResponseMessage('Acceptance tokens retrieved successfully')
  getAcceptanceTokens(): Promise<AcceptanceTokens> {
    return this.getAcceptanceTokensUseCase.execute();
  }
}
