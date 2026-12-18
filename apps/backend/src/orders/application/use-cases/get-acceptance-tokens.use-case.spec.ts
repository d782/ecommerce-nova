import { Test } from '@nestjs/testing';
import {
  PAYMENT_GATEWAY,
  type AcceptanceTokens,
  type PaymentGatewayPort,
} from '../../domain/ports/payment-gateway.port.js';
import { GetAcceptanceTokensUseCase } from './get-acceptance-tokens.use-case.js';

describe('GetAcceptanceTokensUseCase', () => {
  it('delegates to PaymentGatewayPort.getAcceptanceTokens', async () => {
    const tokens: AcceptanceTokens = {
      endUserPolicy: {
        acceptanceToken: 'token-1',
        permalink: 'https://cdn.example.com/terms.pdf',
        type: 'END_USER_POLICY',
      },
      personalDataAuth: {
        acceptanceToken: 'token-2',
        permalink: 'https://cdn.example.com/privacy.pdf',
        type: 'PERSONAL_DATA_AUTH',
      },
    };

    const paymentGateway: PaymentGatewayPort = {
      getAcceptanceTokens: vi.fn().mockResolvedValue(tokens),
      getTokenizationPublicKey: vi.fn(),
      tokenizeCard: vi.fn(),
      getTransactionStatus: vi.fn(),
      processPayment: vi.fn(),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        GetAcceptanceTokensUseCase,
        { provide: PAYMENT_GATEWAY, useValue: paymentGateway },
      ],
    }).compile();

    const useCase = moduleRef.get(GetAcceptanceTokensUseCase);
    await expect(useCase.execute()).resolves.toEqual(tokens);
  });
});
