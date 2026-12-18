import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { firstValueFrom, of } from 'rxjs';
import { PaginatedResult } from './api-response.js';
import { ApiResponseInterceptor } from './api-response.interceptor.js';

describe('ApiResponseInterceptor', () => {
  const createContext = (): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
    }) as unknown as ExecutionContext;

  it('wraps plain data in standard response format', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const interceptor = new ApiResponseInterceptor(reflector);
    const next: CallHandler = { handle: () => of({ id: '1' }) };

    const result = await firstValueFrom(
      interceptor.intercept(createContext(), next),
    );

    expect(result).toEqual({
      success: true,
      message: 'OK',
      data: { id: '1' },
      meta: null,
    });
  });

  it('includes pagination meta when handler returns PaginatedResult', async () => {
    const reflector = {
      getAllAndOverride: vi
        .fn()
        .mockReturnValue('Products retrieved successfully'),
    } as unknown as Reflector;
    const interceptor = new ApiResponseInterceptor(reflector);
    const paginated = new PaginatedResult([{ id: '1' }], 25, 2, 10);
    const next: CallHandler = { handle: () => of(paginated) };

    const result = await firstValueFrom(
      interceptor.intercept(createContext(), next),
    );

    expect(result).toEqual({
      success: true,
      message: 'Products retrieved successfully',
      data: [{ id: '1' }],
      meta: {
        page: 2,
        limit: 10,
        total: 25,
        totalPages: 3,
      },
    });
  });

  it('normalizes undefined payload to data: null', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue('Deleted'),
    } as unknown as Reflector;
    const interceptor = new ApiResponseInterceptor(reflector);
    const next: CallHandler = { handle: () => of(undefined) };

    const result = await firstValueFrom(
      interceptor.intercept(createContext(), next),
    );

    expect(result).toEqual({
      success: true,
      message: 'Deleted',
      data: null,
      meta: null,
    });
  });
});
