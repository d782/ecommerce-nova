import {
  Injectable,
  RequestTimeoutException,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  TimeoutError,
  catchError,
  throwError,
  timeout,
  type Observable,
} from 'rxjs';
import { REQUEST_TIMEOUT_KEY } from './request-timeout.decorator.js';

const DEFAULT_HTTP_TIMEOUT_MS = 30_000;

@Injectable()
export class HttpTimeoutInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const routeTimeout = this.reflector.getAllAndOverride<number>(
      REQUEST_TIMEOUT_KEY,
      [context.getHandler(), context.getClass()],
    );
    const timeoutMs = routeTimeout ?? this.getDefaultTimeoutMs();

    return next.handle().pipe(
      timeout(timeoutMs),
      catchError((error: unknown) => {
        if (error instanceof TimeoutError) {
          return throwError(
            () => new RequestTimeoutException('Request timeout exceeded'),
          );
        }
        return throwError(() => error);
      }),
    );
  }

  private getDefaultTimeoutMs(): number {
    const parsed = Number(process.env.HTTP_TIMEOUT_MS);
    return Number.isFinite(parsed) && parsed > 0
      ? parsed
      : DEFAULT_HTTP_TIMEOUT_MS;
  }
}
