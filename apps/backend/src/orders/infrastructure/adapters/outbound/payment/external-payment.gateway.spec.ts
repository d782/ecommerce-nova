import { createHash } from 'node:crypto';
import {
  BadGatewayException,
  GatewayTimeoutException,
  InternalServerErrorException,
} from '@nestjs/common';
import { exportSPKI, generateKeyPair, jwtDecrypt } from 'jose';
import { ExternalPaymentGateway } from './external-payment.gateway.js';

describe('ExternalPaymentGateway', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.PAYMENT_GATEWAY_URL = 'https://api-sandbox.example.com/v1/';
    process.env.PAYMENT_GATEWAY_PUBLIC_KEY = 'pub_test_123456';
    process.env.PAYMENT_GATEWAY_PRIVATE_KEY = 'prv_test_secret_789';
    process.env.PAYMENT_GATEWAY_INTEGRITY_SECRET = 'integrity_secret_xyz';
    process.env.PAYMENT_GATEWAY_POLL_INTERVAL_MS = '0';
    process.env.PAYMENT_GATEWAY_POLL_MAX_ATTEMPTS = '3';
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    process.env = { ...originalEnv };
  });

  it('fetches and maps acceptance tokens from GET /merchants/info', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          data: {
            presigned_acceptance: {
              acceptance_token: 'token-policy',
              permalink: 'https://cdn.example.com/terms.pdf',
              type: 'END_USER_POLICY',
            },
            presigned_personal_data_auth: {
              acceptance_token: 'token-privacy',
              permalink: 'https://cdn.example.com/privacy.pdf',
              type: 'PERSONAL_DATA_AUTH',
            },
          },
        }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const gateway = new ExternalPaymentGateway();
    const result = await gateway.getAcceptanceTokens();

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-sandbox.example.com/v1/merchants/info',
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'x-merchant-public-key': 'pub_test_123456',
        },
        body: undefined,
        signal: expect.any(AbortSignal),
      },
    );
    expect(result).toEqual({
      endUserPolicy: {
        acceptanceToken: 'token-policy',
        permalink: 'https://cdn.example.com/terms.pdf',
        type: 'END_USER_POLICY',
      },
      personalDataAuth: {
        acceptanceToken: 'token-privacy',
        permalink: 'https://cdn.example.com/privacy.pdf',
        type: 'PERSONAL_DATA_AUTH',
      },
    });
  });

  it('caches acceptance tokens for 5 minutes and refreshes after TTL expires', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-17T20:00:00.000Z'));

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              presigned_acceptance: {
                acceptance_token: 'token-v1',
                permalink: 'https://cdn.example.com/terms.pdf',
                type: 'END_USER_POLICY',
              },
              presigned_personal_data_auth: {
                acceptance_token: 'privacy-v1',
                permalink: 'https://cdn.example.com/privacy.pdf',
                type: 'PERSONAL_DATA_AUTH',
              },
            },
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              presigned_acceptance: {
                acceptance_token: 'token-v2',
                permalink: 'https://cdn.example.com/terms.pdf',
                type: 'END_USER_POLICY',
              },
              presigned_personal_data_auth: {
                acceptance_token: 'privacy-v2',
                permalink: 'https://cdn.example.com/privacy.pdf',
                type: 'PERSONAL_DATA_AUTH',
              },
            },
          }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const gateway = new ExternalPaymentGateway();
    const first = await gateway.getAcceptanceTokens();

    // Dentro de los 5 minutos: debe devolver caché sin nueva llamada HTTP
    vi.advanceTimersByTime(4 * 60 * 1000);
    const second = await gateway.getAcceptanceTokens();

    expect(second).toEqual(first);
    expect(second.endUserPolicy.acceptanceToken).toBe('token-v1');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Pasados los 5 minutos: debe volver a consultar la API
    vi.advanceTimersByTime(60 * 1000 + 1);
    const third = await gateway.getAcceptanceTokens();

    expect(third.endUserPolicy.acceptanceToken).toBe('token-v2');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('deduplicates concurrent acceptance token requests and does not cache failures', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('temporary failure'))
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              presigned_acceptance: {
                acceptance_token: 'token-shared',
                permalink: 'https://cdn.example.com/terms.pdf',
                type: 'END_USER_POLICY',
              },
              presigned_personal_data_auth: {
                acceptance_token: 'privacy-shared',
                permalink: 'https://cdn.example.com/privacy.pdf',
                type: 'PERSONAL_DATA_AUTH',
              },
            },
          }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const gateway = new ExternalPaymentGateway();

    await expect(gateway.getAcceptanceTokens()).rejects.toThrow(
      BadGatewayException,
    );

    const [a, b, c] = await Promise.all([
      gateway.getAcceptanceTokens(),
      gateway.getAcceptanceTokens(),
      gateway.getAcceptanceTokens(),
    ]);

    expect(a.endUserPolicy.acceptanceToken).toBe('token-shared');
    expect(b).toEqual(a);
    expect(c).toEqual(a);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('throws InternalServerErrorException when gateway config is missing', async () => {
    delete process.env.PAYMENT_GATEWAY_PUBLIC_KEY;
    const gateway = new ExternalPaymentGateway();

    await expect(gateway.getAcceptanceTokens()).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('throws BadGatewayException when gateway returns a non-OK status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401 }),
    );
    const gateway = new ExternalPaymentGateway();

    await expect(gateway.getAcceptanceTokens()).rejects.toThrow(
      BadGatewayException,
    );
  });

  it('throws BadGatewayException when gateway response is missing required fields', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ data: {} }),
      }),
    );
    const gateway = new ExternalPaymentGateway();

    await expect(gateway.getAcceptanceTokens()).rejects.toThrow(
      BadGatewayException,
    );
  });

  it('fetches and returns publicKey from GET /tokens/keys/tokenization', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          data: {
            publicKey: '-----BEGIN PUBLIC KEY-----\nABC\n-----END PUBLIC KEY-----',
          },
        }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const gateway = new ExternalPaymentGateway();
    const result = await gateway.getTokenizationPublicKey();

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-sandbox.example.com/v1/tokens/keys/tokenization',
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer pub_test_123456',
        },
        body: undefined,
        signal: expect.any(AbortSignal),
      },
    );
    expect(result).toBe(
      '-----BEGIN PUBLIC KEY-----\nABC\n-----END PUBLIC KEY-----',
    );
  });

  it('throws BadGatewayException when tokenization response is missing publicKey', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ data: {} }),
      }),
    );
    const gateway = new ExternalPaymentGateway();

    await expect(gateway.getTokenizationPublicKey()).rejects.toThrow(
      BadGatewayException,
    );
  });

  it('tokenizes card by fetching publicKey, encrypting JWE (RSA-OAEP-256/A256GCM), and posting to /tokens/cards', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RSA-OAEP-256');
    const spki = await exportSPKI(publicKey);

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ data: { publicKey: spki } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            status: 'CREATED',
            data: {
              id: 'tok_test_123456',
              brand: 'VISA',
              last_four: '4242',
              exp_month: '08',
              exp_year: '28',
              card_holder: 'José Pérez',
            },
          }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const gateway = new ExternalPaymentGateway();
    const result = await gateway.tokenizeCard({
      cardNumber: '4242 4242 4242 4242',
      cvc: '123',
      expiry: '08/28',
      cardHolder: 'José Pérez',
    });

    expect(result).toEqual({
      token: 'tok_test_123456',
      brand: 'VISA',
      lastFour: '4242',
      expMonth: '08',
      expYear: '28',
      cardHolder: 'José Pérez',
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [secondUrl, secondInit] = fetchMock.mock.calls[1] as [
      string,
      RequestInit,
    ];
    expect(secondUrl).toBe('https://api-sandbox.example.com/v1/tokens/cards');
    expect(secondInit.method).toBe('POST');
    expect(secondInit.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer pub_test_123456',
    });

    const parsedBody = JSON.parse(secondInit.body as string) as {
      payload: string;
    };
    const decrypted = await jwtDecrypt(parsedBody.payload, privateKey);
    expect(decrypted.protectedHeader).toEqual({
      alg: 'RSA-OAEP-256',
      enc: 'A256GCM',
    });
    expect(decrypted.payload).toEqual({
      number: '4242424242424242',
      cvc: '123',
      exp_month: '08',
      exp_year: '28',
      card_holder: 'José Pérez',
    });
  });

  it('throws BadGatewayException when encryption publicKey is invalid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ data: { publicKey: 'invalid-pem-key' } }),
      }),
    );

    const gateway = new ExternalPaymentGateway();
    await expect(
      gateway.tokenizeCard({
        cardNumber: '4242424242424242',
        cvc: '123',
        expiry: '08/28',
        cardHolder: 'José Pérez',
      }),
    ).rejects.toThrow(BadGatewayException);
  });

  it('throws GatewayTimeoutException (504) when upstream fetch times out', async () => {
    const timeoutError = new DOMException('The operation timed out', 'TimeoutError');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(timeoutError));
    const gateway = new ExternalPaymentGateway();

    await expect(gateway.getAcceptanceTokens()).rejects.toThrow(
      GatewayTimeoutException,
    );
  });

  it('throws BadGatewayException on network failure', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));
    const gateway = new ExternalPaymentGateway();

    await expect(gateway.getAcceptanceTokens()).rejects.toThrow(
      BadGatewayException,
    );
  });

  it('fetches transaction status via GET /transactions/:id and maps VOIDED to DECLINED', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          data: {
            id: '1292-1602113476-10985',
            reference: 'ORDER-2024-001',
            status: 'VOIDED',
            status_message: 'Transacción anulada',
          },
        }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const gateway = new ExternalPaymentGateway();
    const result = await gateway.getTransactionStatus('1292-1602113476-10985');

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api-sandbox.example.com/v1/transactions/1292-1602113476-10985',
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer prv_test_secret_789',
        },
        body: undefined,
        signal: expect.any(AbortSignal),
      },
    );
    expect(result).toEqual({
      id: '1292-1602113476-10985',
      reference: 'ORDER-2024-001',
      status: 'DECLINED',
      statusMessage: 'Transacción anulada',
    });
  });

  it('processes payment in exact order: 1) acceptance tokens, 2) public key, 3) tokenize, 4) create tx & poll until APPROVED', async () => {
    const { publicKey } = await generateKeyPair('RSA-OAEP-256');
    const spki = await exportSPKI(publicKey);
    const transactionId = '660e8400-e29b-41d4-a716-446655440001';
    const expectedSignature = createHash('sha256')
      .update(`${transactionId}20800000COPintegrity_secret_xyz`)
      .digest('hex');

    const fetchMock = vi
      .fn()
      // 1. GET /merchants/info
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              presigned_acceptance: {
                acceptance_token: 'acc_from_gateway',
                permalink: 'https://cdn.example.com/terms.pdf',
                type: 'END_USER_POLICY',
              },
              presigned_personal_data_auth: {
                acceptance_token: 'acc_privacy',
                permalink: 'https://cdn.example.com/privacy.pdf',
                type: 'PERSONAL_DATA_AUTH',
              },
            },
          }),
      })
      // 2. GET /tokens/keys/tokenization
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ data: { publicKey: spki } }),
      })
      // 3. POST /tokens/cards
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            status: 'CREATED',
            data: {
              id: 'tok_test_999',
              brand: 'VISA',
              last_four: '4242',
              exp_month: '08',
              exp_year: '28',
              card_holder: 'María Gómez',
            },
          }),
      })
      // 4. POST /transactions -> PENDING
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              id: 'ext-tx-001',
              reference: transactionId,
              status: 'PENDING',
              status_message: 'Procesando',
            },
          }),
      })
      // 5. GET /transactions/ext-tx-001 -> APPROVED
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              id: 'ext-tx-001',
              reference: transactionId,
              status: 'APPROVED',
              status_message: 'Aprobada',
            },
          }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const gateway = new ExternalPaymentGateway();
    const result = await gateway.processPayment({
      transactionId,
      amount: 208000,
      customerEmail: 'maria@example.com',
      installments: 2,
      ip: '::ffff:192.168.1.100',
      card: {
        cardNumber: '4242424242424242',
        cardHolder: 'María Gómez',
        expiry: '08/28',
        cvc: '123',
      },
    });

    expect(result).toEqual({
      status: 'APPROVED',
      paymentReference: transactionId,
      externalTransactionId: 'ext-tx-001',
    });

    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      'https://api-sandbox.example.com/v1/merchants/info',
    );
    expect(fetchMock.mock.calls[1]?.[0]).toBe(
      'https://api-sandbox.example.com/v1/tokens/keys/tokenization',
    );
    expect(fetchMock.mock.calls[2]?.[0]).toBe(
      'https://api-sandbox.example.com/v1/tokens/cards',
    );

    const [txUrl, txInit] = fetchMock.mock.calls[3] as [string, RequestInit];
    expect(txUrl).toBe('https://api-sandbox.example.com/v1/transactions');
    expect(txInit.method).toBe('POST');
    expect(txInit.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: 'Bearer prv_test_secret_789',
    });
    expect(JSON.parse(txInit.body as string)).toEqual({
      amount_in_cents: 20800000,
      currency: 'COP',
      customer_email: 'maria@example.com',
      payment_method: {
        type: 'CARD',
        token: 'tok_test_999',
        installments: 2,
      },
      signature: expectedSignature,
      payment_method_type: 'CARD',
      reference: transactionId,
      acceptance_token: 'acc_from_gateway',
      ip: '192.168.1.100',
    });
  });

  it('returns ERROR with externalTransactionId when transaction stays PENDING after max poll attempts', async () => {
    const { publicKey } = await generateKeyPair('RSA-OAEP-256');
    const spki = await exportSPKI(publicKey);
    process.env.PAYMENT_GATEWAY_POLL_MAX_ATTEMPTS = '1';

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              presigned_acceptance: {
                acceptance_token: 'acc_1',
                permalink: 'https://cdn.example.com/terms.pdf',
                type: 'END_USER_POLICY',
              },
              presigned_personal_data_auth: {
                acceptance_token: 'acc_2',
                permalink: 'https://cdn.example.com/privacy.pdf',
                type: 'PERSONAL_DATA_AUTH',
              },
            },
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ data: { publicKey: spki } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              id: 'tok_test_1',
              brand: 'VISA',
              last_four: '4242',
              exp_month: '08',
              exp_year: '28',
              card_holder: 'María Gómez',
            },
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: { id: 'ext-tx-stuck', reference: 'ref-1', status: 'PENDING' },
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            data: { id: 'ext-tx-stuck', reference: 'ref-1', status: 'PENDING' },
          }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const gateway = new ExternalPaymentGateway();
    const result = await gateway.processPayment({
      transactionId: 'ref-1',
      amount: 10000,
      customerEmail: 'maria@example.com',
      card: {
        cardNumber: '4242424242424242',
        cardHolder: 'María Gómez',
        expiry: '08/28',
        cvc: '123',
      },
    });

    expect(result).toEqual({
      status: 'ERROR',
      paymentReference: 'ref-1',
      externalTransactionId: 'ext-tx-stuck',
    });
  });

  it('throws InternalServerErrorException when private key or integrity secret is missing', async () => {
    delete process.env.PAYMENT_GATEWAY_INTEGRITY_SECRET;
    const gateway = new ExternalPaymentGateway();

    await expect(
      gateway.processPayment({
        transactionId: 'ref-1',
        amount: 10000,
        customerEmail: 'maria@example.com',
        card: {
          cardNumber: '4242424242424242',
          cardHolder: 'María Gómez',
          expiry: '08/28',
          cvc: '123',
        },
      }),
    ).rejects.toThrow(InternalServerErrorException);
  });
});
