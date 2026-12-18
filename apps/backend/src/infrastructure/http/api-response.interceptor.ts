import {
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { map, type Observable } from 'rxjs';
import { type ApiResponse, PaginatedResult } from './api-response.js';
import { RESPONSE_MESSAGE_KEY } from './response-message.decorator.js';

@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse> {
    const customMessage = this.reflector.getAllAndOverride<string>(
      RESPONSE_MESSAGE_KEY,
      [context.getHandler(), context.getClass()],
    );
    const message = customMessage ?? 'OK';

    return next.handle().pipe(
      map((payload): ApiResponse => {
        if (payload instanceof PaginatedResult) {
          return {
            success: true,
            message,
            data: payload.data,
            meta: payload.meta,
          };
        }

        return {
          success: true,
          message,
          data: payload ?? null,
          meta: null,
        };
      }),
    );
  }
}
