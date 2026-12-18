import type { ThrottlerModuleOptions } from '@nestjs/throttler';

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const RATE_LIMIT_PRESETS = {
  // Protección estricta contra card-testing y acaparamiento de inventario
  PAYMENT_TRANSACTION: {
    short: { ttl: 10_000, limit: 2 },
    default: { ttl: 60_000, limit: 5 },
  },
  // Lectura de metadatos de pago (ya cacheada en backend)
  PAYMENT_READ: {
    short: { ttl: 10_000, limit: 5 },
    default: { ttl: 60_000, limit: 20 },
  },
  // Escrituras de catálogo
  CATALOG_WRITE: {
    short: { ttl: 10_000, limit: 5 },
    default: { ttl: 60_000, limit: 20 },
  },
  // Consulta de cliente por email (protección contra enumeración de PII)
  CUSTOMER_LOOKUP: {
    short: { ttl: 10_000, limit: 3 },
    default: { ttl: 60_000, limit: 10 },
  },
} as const;

export function buildThrottlerOptions(): ThrottlerModuleOptions {
  return {
    errorMessage: 'Too many requests. Please try again later.',
    throttlers: [
      {
        name: 'short',
        ttl: parsePositiveInt(process.env.RATE_LIMIT_SHORT_TTL_MS, 10_000),
        limit: parsePositiveInt(process.env.RATE_LIMIT_SHORT_LIMIT, 10),
      },
      {
        name: 'default',
        ttl: parsePositiveInt(process.env.RATE_LIMIT_TTL_MS, 60_000),
        limit: parsePositiveInt(process.env.RATE_LIMIT_LIMIT, 60),
      },
    ],
  };
}
