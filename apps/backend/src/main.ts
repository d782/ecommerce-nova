import type { Server } from 'node:http';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { loadEnv } from './infrastructure/database/env.js';

function parseTimeout(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

async function bootstrap() {
  loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  if ((process.env.TRUST_PROXY ?? 'true') !== 'false') {
    app.set('trust proxy', 1);
  }
  app.enableCors();
  app.enableShutdownHooks();

  const server = app.getHttpServer() as Server;
  server.keepAliveTimeout = parseTimeout(
    process.env.HTTP_KEEP_ALIVE_TIMEOUT_MS,
    5_000,
  );
  server.headersTimeout = parseTimeout(
    process.env.HTTP_HEADERS_TIMEOUT_MS,
    15_000,
  );
  server.requestTimeout = parseTimeout(
    process.env.HTTP_SERVER_REQUEST_TIMEOUT_MS,
    50_000,
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
