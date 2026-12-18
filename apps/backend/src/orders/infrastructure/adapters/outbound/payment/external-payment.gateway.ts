import { createHash } from 'node:crypto';
import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type {
  AcceptanceTokens,
  GatewayTransaction,
  PaymentCardInput,
  PaymentGatewayPort,
  ProcessPaymentInput,
  ProcessPaymentResult,
  TokenizedCard,
} from '../../../../domain/ports/payment-gateway.port.js';
import { encryptCardInfo } from './card-encryption.util.js';
import {
  ExternalPaymentMapper,
  type ExternalMerchantInfoResponse,
  type ExternalTokenizationKeyResponse,
  type ExternalTokenizeCardResponse,
  type ExternalTransactionResponse,
} from './external-payment.mapper.js';

const DEFAULT_CURRENCY = 'COP';
const DEFAULT_POLL_MAX_ATTEMPTS = 10;
const DEFAULT_POLL_INTERVAL_MS = 1000;
const DEFAULT_REQUEST_TIMEOUT_MS = 10_000;
const DEFAULT_ACCEPTANCE_CACHE_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class ExternalPaymentGateway implements PaymentGatewayPort {
  private acceptanceCache: {
    value: AcceptanceTokens;
    expiresAt: number;
  } | null = null;
  private acceptanceInFlight: Promise<AcceptanceTokens> | null = null;

  async getAcceptanceTokens(): Promise<AcceptanceTokens> {
    if (this.acceptanceCache && Date.now() < this.acceptanceCache.expiresAt) {
      return this.acceptanceCache.value;
    }

    if (this.acceptanceInFlight) {
      return this.acceptanceInFlight;
    }

    const request = this.fetchAcceptanceTokens()
      .then((tokens) => {
        this.acceptanceCache = {
          value: tokens,
          expiresAt: Date.now() + this.getAcceptanceCacheTtlMs(),
        };
        return tokens;
      })
      .finally(() => {
        this.acceptanceInFlight = null;
      });

    this.acceptanceInFlight = request;
    return request;
  }

  private async fetchAcceptanceTokens(): Promise<AcceptanceTokens> {
    const { publicKey } = this.getPublicConfig();
    const payload = await this.requestJson<ExternalMerchantInfoResponse>(
      '/merchants/info',
      { method: 'GET', headers: { 'x-merchant-public-key': publicKey } },
    );
    return ExternalPaymentMapper.toAcceptanceTokens(payload);
  }

  async getTokenizationPublicKey(): Promise<string> {
    const { publicKey } = this.getPublicConfig();
    const payload = await this.requestJson<ExternalTokenizationKeyResponse>(
      '/tokens/keys/tokenization',
      { headers: { Authorization: `Bearer ${publicKey}` } },
    );

    return ExternalPaymentMapper.toTokenizationPublicKey(payload);
  }

  async tokenizeCard(
    card: PaymentCardInput,
    providedPublicKey?: string,
  ): Promise<TokenizedCard> {
    const { publicKey } = this.getPublicConfig();
    const [expMonth, expYear] = card.expiry.trim().split('/');
    if (!expMonth || !expYear) {
      throw new BadRequestException('Card expiry must use MM/YY format');
    }

    const encryptionPublicKey =
      providedPublicKey ?? (await this.getTokenizationPublicKey());

    let encryptedPayload: string;
    try {
      encryptedPayload = await encryptCardInfo(
        {
          number: card.cardNumber.replace(/\D/g, ''),
          cvc: card.cvc.replace(/\D/g, ''),
          exp_month: expMonth,
          exp_year: expYear,
          card_holder: card.cardHolder.trim(),
        },
        encryptionPublicKey,
      );
    } catch {
      throw new BadGatewayException('Failed to encrypt card information');
    }

    const response = await this.requestJson<ExternalTokenizeCardResponse>(
      '/tokens/cards',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${publicKey}` },
        body: { payload: encryptedPayload },
      },
    );

    return ExternalPaymentMapper.toTokenizedCard(response);
  }

  async getTransactionStatus(
    externalTransactionId: string,
  ): Promise<GatewayTransaction> {
    const { privateKey } = this.getPrivateConfig();
    const response = await this.requestJson<ExternalTransactionResponse>(
      `/transactions/${encodeURIComponent(externalTransactionId)}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${privateKey}` },
      },
    );

    return ExternalPaymentMapper.toGatewayTransaction(response);
  }

  async processPayment(
    input: ProcessPaymentInput,
  ): Promise<ProcessPaymentResult> {
    const { privateKey, integritySecret } = this.getPrivateConfig();

    // 1. Obtener tokens de aceptación
    const acceptanceTokens = await this.getAcceptanceTokens();
    const acceptanceToken =
      input.acceptanceToken?.trim() ||
      acceptanceTokens.endUserPolicy.acceptanceToken;

    // 2. Obtener public key de tokenización
    const encryptionPublicKey = await this.getTokenizationPublicKey();

    // 3. Tokenizar tarjeta
    const tokenizedCard = await this.tokenizeCard(
      input.card,
      encryptionPublicKey,
    );

    // 4. Crear transacción en la pasarela externa
    const currency = input.currency ?? DEFAULT_CURRENCY;
    const amountInCents = Math.round(input.amount * 100);
    const signature = this.buildIntegritySignature(
      input.transactionId,
      amountInCents,
      currency,
      integritySecret,
    );

    const createdResponse = await this.requestJson<ExternalTransactionResponse>(
      '/transactions',
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${privateKey}` },
        body: {
          amount_in_cents: amountInCents,
          currency,
          customer_email: input.customerEmail,
          payment_method: {
            type: 'CARD',
            token: tokenizedCard.token,
            installments: input.installments ?? 1,
          },
          signature,
          payment_method_type: 'CARD',
          reference: input.transactionId,
          acceptance_token: acceptanceToken,
          ip: this.normalizeIp(input.ip),
        },
      },
    );

    let transaction = ExternalPaymentMapper.toGatewayTransaction(createdResponse);
    transaction = await this.waitForFinalStatus(transaction);

    return {
      status: transaction.status === 'PENDING' ? 'ERROR' : transaction.status,
      paymentReference: transaction.reference,
      externalTransactionId: transaction.id,
    };
  }

  private async waitForFinalStatus(
    initial: GatewayTransaction,
  ): Promise<GatewayTransaction> {
    let current = initial;
    const { maxAttempts, intervalMs } = this.getPollingConfig();

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      if (current.status !== 'PENDING') {
        return current;
      }

      if (intervalMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
      }

      current = await this.getTransactionStatus(current.id);
    }

    return current;
  }

  private buildIntegritySignature(
    reference: string,
    amountInCents: number,
    currency: string,
    integritySecret: string,
  ): string {
    return createHash('sha256')
      .update(`${reference}${amountInCents}${currency}${integritySecret}`)
      .digest('hex');
  }

  private normalizeIp(rawIp?: string): string {
    if (!rawIp || rawIp.trim() === '' || rawIp === '::1') {
      return '127.0.0.1';
    }
    return rawIp.replace(/^::ffff:/, '').trim();
  }

  private async requestJson<T>(
    path: string,
    options: {
      method?: 'GET' | 'POST';
      headers?: Record<string, string>;
      body?: unknown;
    } = {},
  ): Promise<T> {
    const { baseUrl } = this.getPublicConfig();
    const { method = 'GET', headers = {}, body } = options;
    const endpoint = `${baseUrl}${path}`;

    const requestHeaders: Record<string, string> = {
      Accept: 'application/json',
      ...headers,
    };

    if (body !== undefined) {
      requestHeaders['Content-Type'] = 'application/json';
    }

    const timeoutMs = this.getRequestTimeoutMs();
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method,
        headers: requestHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === 'TimeoutError' || error.name === 'AbortError')
      ) {
        throw new GatewayTimeoutException(
          `External payment gateway request timed out after ${timeoutMs}ms`,
        );
      }
      throw new BadGatewayException(
        'Could not reach the external payment gateway',
      );
    }
    if (!response.ok) {
      throw new BadGatewayException(
        `Payment gateway returned status ${response.status}`,
      );
    }

    try {
      return (await response.json()) as T;
    } catch {
      throw new BadGatewayException(
        'Payment gateway returned a non-JSON response',
      );
    }
  }

  private getPublicConfig(): { baseUrl: string; publicKey: string } {
    const baseUrl = process.env.PAYMENT_GATEWAY_URL?.trim().replace(/\/+$/, '');
    const publicKey = process.env.PAYMENT_GATEWAY_PUBLIC_KEY?.trim();

    if (!baseUrl || !publicKey) {
      throw new InternalServerErrorException(
        'Payment gateway configuration is missing (PAYMENT_GATEWAY_URL, PAYMENT_GATEWAY_PUBLIC_KEY)',
      );
    }

    return { baseUrl, publicKey };
  }

  private getPrivateConfig(): { privateKey: string; integritySecret: string } {
    const privateKey = process.env.PAYMENT_GATEWAY_PRIVATE_KEY?.trim();
    const integritySecret = process.env.PAYMENT_GATEWAY_INTEGRITY_SECRET?.trim();

    if (!privateKey || !integritySecret) {
      throw new InternalServerErrorException(
        'Payment gateway configuration is missing (PAYMENT_GATEWAY_PRIVATE_KEY, PAYMENT_GATEWAY_INTEGRITY_SECRET)',
      );
    }

    return { privateKey, integritySecret };
  }

  private getAcceptanceCacheTtlMs(): number {
    const parsed = Number(process.env.PAYMENT_GATEWAY_ACCEPTANCE_TTL_MS);
    return Number.isFinite(parsed) && parsed > 0
      ? parsed
      : DEFAULT_ACCEPTANCE_CACHE_TTL_MS;
  }

  private getRequestTimeoutMs(): number {
    const parsed = Number(process.env.PAYMENT_GATEWAY_TIMEOUT_MS);
    return Number.isFinite(parsed) && parsed > 0
      ? parsed
      : DEFAULT_REQUEST_TIMEOUT_MS;
  }

  private getPollingConfig(): { maxAttempts: number; intervalMs: number } {
    const parsedAttempts = Number(process.env.PAYMENT_GATEWAY_POLL_MAX_ATTEMPTS);
    const parsedInterval = Number(process.env.PAYMENT_GATEWAY_POLL_INTERVAL_MS);

    return {
      maxAttempts:
        Number.isInteger(parsedAttempts) && parsedAttempts >= 0
          ? parsedAttempts
          : DEFAULT_POLL_MAX_ATTEMPTS,
      intervalMs:
        Number.isFinite(parsedInterval) && parsedInterval >= 0
          ? parsedInterval
          : DEFAULT_POLL_INTERVAL_MS,
    };
  }
}
