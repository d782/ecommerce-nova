import { BadGatewayException } from '@nestjs/common';
import type {
  AcceptanceDocument,
  AcceptanceTokens,
  GatewayTransaction,
  GatewayTransactionState,
  TokenizedCard,
} from '../../../../domain/ports/payment-gateway.port.js';

interface ExternalAcceptanceDocument {
  acceptance_token?: unknown;
  permalink?: unknown;
  type?: unknown;
}

export interface ExternalMerchantInfoResponse {
  data?: {
    presigned_acceptance?: ExternalAcceptanceDocument;
    presigned_personal_data_auth?: ExternalAcceptanceDocument;
  };
}

export interface ExternalTokenizationKeyResponse {
  data?: {
    publicKey?: unknown;
  };
}

export interface ExternalTokenizeCardResponse {
  status?: unknown;
  data?: {
    id?: unknown;
    brand?: unknown;
    last_four?: unknown;
    exp_month?: unknown;
    exp_year?: unknown;
    card_holder?: unknown;
  };
}

export interface ExternalTransactionResponse {
  data?: {
    id?: unknown;
    reference?: unknown;
    status?: unknown;
    status_message?: unknown;
  };
}

function mapDocument(
  raw: ExternalAcceptanceDocument | undefined,
  fieldName: string,
): AcceptanceDocument {
  if (
    !raw ||
    typeof raw.acceptance_token !== 'string' ||
    typeof raw.permalink !== 'string' ||
    typeof raw.type !== 'string'
  ) {
    throw new BadGatewayException(
      `Invalid payment gateway response: missing ${fieldName}`,
    );
  }

  return {
    acceptanceToken: raw.acceptance_token,
    permalink: raw.permalink,
    type: raw.type,
  };
}

function mapExternalStatus(status: unknown): GatewayTransactionState {
  switch (status) {
    case 'PENDING':
      return 'PENDING';
    case 'APPROVED':
      return 'APPROVED';
    case 'DECLINED':
    case 'VOIDED':
      return 'DECLINED';
    case 'ERROR':
      return 'ERROR';
    default:
      throw new BadGatewayException(
        'Invalid payment gateway response: unknown transaction status',
      );
  }
}

export class ExternalPaymentMapper {
  static toAcceptanceTokens(
    payload: ExternalMerchantInfoResponse,
  ): AcceptanceTokens {
    return {
      endUserPolicy: mapDocument(
        payload?.data?.presigned_acceptance,
        'presigned_acceptance',
      ),
      personalDataAuth: mapDocument(
        payload?.data?.presigned_personal_data_auth,
        'presigned_personal_data_auth',
      ),
    };
  }

  static toTokenizationPublicKey(
    payload: ExternalTokenizationKeyResponse,
  ): string {
    const publicKey = payload?.data?.publicKey;
    if (typeof publicKey !== 'string' || publicKey.trim().length === 0) {
      throw new BadGatewayException(
        'Invalid payment gateway response: missing publicKey',
      );
    }

    return publicKey;
  }

  static toTokenizedCard(payload: ExternalTokenizeCardResponse): TokenizedCard {
    const data = payload?.data;
    if (
      !data ||
      typeof data.id !== 'string' ||
      typeof data.brand !== 'string' ||
      typeof data.last_four !== 'string' ||
      typeof data.exp_month !== 'string' ||
      typeof data.exp_year !== 'string' ||
      typeof data.card_holder !== 'string'
    ) {
      throw new BadGatewayException(
        'Invalid payment gateway response: missing tokenized card fields',
      );
    }

    return {
      token: data.id,
      brand: data.brand,
      lastFour: data.last_four,
      expMonth: data.exp_month,
      expYear: data.exp_year,
      cardHolder: data.card_holder,
    };
  }

  static toGatewayTransaction(
    payload: ExternalTransactionResponse,
  ): GatewayTransaction {
    const data = payload?.data;
    if (
      !data ||
      typeof data.id !== 'string' ||
      typeof data.reference !== 'string'
    ) {
      throw new BadGatewayException(
        'Invalid payment gateway response: missing transaction fields',
      );
    }

    return {
      id: data.id,
      reference: data.reference,
      status: mapExternalStatus(data.status),
      statusMessage:
        typeof data.status_message === 'string' ? data.status_message : null,
    };
  }
}
