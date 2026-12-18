import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import type { ApiResponse } from './api-response.js';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = this.extractMessage(exception.getResponse(), exception.message);
    }

    const body: ApiResponse<null> = {
      success: false,
      message,
      data: null,
      meta: null,
    };

    response.status(status).json(body);
  }

  private extractMessage(
    exceptionResponse: string | object,
    fallback: string,
  ): string {
    if (typeof exceptionResponse === 'string') {
      return exceptionResponse;
    }

    if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
    ) {
      const rawMessage = (exceptionResponse as { message: unknown }).message;
      if (Array.isArray(rawMessage)) {
        return rawMessage.join(', ');
      }
      if (typeof rawMessage === 'string') {
        return rawMessage;
      }
    }

    return fallback;
  }
}
