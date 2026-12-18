import { Test } from '@nestjs/testing';
import { GetAcceptanceTokensUseCase } from '../../../../application/use-cases/get-acceptance-tokens.use-case.js';
import type { AcceptanceTokens } from '../../../../domain/ports/payment-gateway.port.js';
import { PaymentsController } from './payments.controller.js';

describe('PaymentsController', () => {
  it('delegates GET /payments/acceptance-tokens to GetAcceptanceTokensUseCase', async () => {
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
    const executeMock = vi.fn().mockResolvedValue(tokens);

    const moduleRef = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [
        {
          provide: GetAcceptanceTokensUseCase,
          useValue: { execute: executeMock },
        },
      ],
    }).compile();

    const controller = moduleRef.get(PaymentsController);
    await expect(controller.getAcceptanceTokens()).resolves.toEqual(tokens);
    expect(executeMock).toHaveBeenCalledTimes(1);
  });
});
