import type { ApiResponse } from '../../../shared/api/api-response.types';
import { httpRequest } from '../../../shared/api/http-client';
import type {
  AcceptanceTokens,
  CompleteTransactionPayload,
  CompleteTransactionResult,
  CreateTransactionPayload,
  OrderTransaction,
} from '../types/checkout.types';

const TRANSACTIONS_PATH = '/transactions';
const ACCEPTANCE_TOKENS_PATH = '/payments/acceptance-tokens';

export const transactionsService = {
  getAcceptanceTokens(
    signal?: AbortSignal,
  ): Promise<ApiResponse<AcceptanceTokens>> {
    return httpRequest<AcceptanceTokens>(ACCEPTANCE_TOKENS_PATH, { signal });
  },
  create(
    payload: CreateTransactionPayload,
    idempotencyKey: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<OrderTransaction>> {
    return httpRequest<OrderTransaction>(TRANSACTIONS_PATH, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: payload,
      signal,
    });
  },

  getById(
    transactionId: string,
    signal?: AbortSignal,
  ): Promise<ApiResponse<CompleteTransactionResult>> {
    return httpRequest<CompleteTransactionResult>(
      `${TRANSACTIONS_PATH}/${transactionId}`,
      { signal },
    );
  },

  complete(
    transactionId: string,
    payload: CompleteTransactionPayload,
    signal?: AbortSignal,
  ): Promise<ApiResponse<CompleteTransactionResult>> {
    return httpRequest<CompleteTransactionResult>(
      `${TRANSACTIONS_PATH}/${transactionId}`,
      {
        method: 'PATCH',
        body: payload,
        signal,
      },
    );
  },
};
