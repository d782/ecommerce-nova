import { Controller, Get, type INestApplication } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { Throttle, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ApiExceptionFilter } from './api-exception.filter.js';
import {
  buildThrottlerOptions,
  RATE_LIMIT_PRESETS,
} from './rate-limit.config.js';

@Controller('probe')
class ProbeController {
  @Get('payment')
  @Throttle(RATE_LIMIT_PRESETS.PAYMENT_TRANSACTION)
  payment() {
    return { ok: true };
  }
}

describe('Rate limiting', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot(buildThrottlerOptions())],
      controllers: [ProbeController],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        { provide: APP_FILTER, useClass: ApiExceptionFilter },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('allows up to 2 burst requests on payment routes and blocks the 3rd with 429 standard envelope', async () => {
    const server = app.getHttpServer();

    await request(server).get('/probe/payment').expect(200);
    await request(server).get('/probe/payment').expect(200);

    const blocked = await request(server).get('/probe/payment').expect(429);
    expect(blocked.body).toEqual({
      success: false,
      message: 'Too many requests. Please try again later.',
      data: null,
      meta: null,
    });
  });
});
