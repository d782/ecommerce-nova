import {
  RequestTimeoutException,
  type CallHandler,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { delay, firstValueFrom, of, throwError } from 'rxjs';
import { HttpTimeoutInterceptor } from './http-timeout.interceptor.js';

describe('HttpTimeoutInterceptor', () => {
  const originalTimeout = process.env.HTTP_TIMEOUT_MS;

  const createContext = (): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
    }) as unknown as ExecutionContext;

  afterEach(() => {
    if (originalTimeout === undefined) {
      delete process.env.HTTP_TIMEOUT_MS;
    } else {
      process.env.HTTP_TIMEOUT_MS = originalTimeout;
    }
  });

  it('passes through responses that complete before timeout', async () => {
    process.env.HTTP_TIMEOUT_MS = '200';
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const interceptor = new HttpTimeoutInterceptor(reflector);
    const next: CallHandler = { handle: () => of({ ok: true }) };

    await expect(
      firstValueFrom(interceptor.intercept(createContext(), next)),
    ).resolves.toEqual({ ok: true });
  });

  it('throws RequestTimeoutException (408) when default timeout is exceeded', async () => {
    process.env.HTTP_TIMEOUT_MS = '25';
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const interceptor = new HttpTimeoutInterceptor(reflector);
    const next: CallHandler = { handle: () => of('slow').pipe(delay(120)) };

    await expect(
      firstValueFrom(interceptor.intercept(createContext(), next)),
    ).rejects.toThrow(RequestTimeoutException);
  });

  it('respects per-route @RequestTimeout metadata override', async () => {
    process.env.HTTP_TIMEOUT_MS = '500';
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(20),
    } as unknown as Reflector;
    const interceptor = new HttpTimeoutInterceptor(reflector);
    const next: CallHandler = { handle: () => of('slow').pipe(delay(100)) };

    await expect(
      firstValueFrom(interceptor.intercept(createContext(), next)),
    ).rejects.toThrow(RequestTimeoutException);
  });

  it('rethrows non-timeout errors untouched', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(200),
    } as unknown as Reflector;
    const interceptor = new HttpTimeoutInterceptor(reflector);
    const boom = new Error('boom');
    const next: CallHandler = { handle: () => throwError(() => boom) };

    await expect(
      firstValueFrom(interceptor.intercept(createContext(), next)),
    ).rejects.toBe(boom);
  });
});
