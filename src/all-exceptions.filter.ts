import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { ApiResponseBody } from './api-response';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') throw exception;
    const { httpAdapter } = this.httpAdapterHost;
    const res = host.switchToHttp().getResponse();
    if (httpAdapter.isHeadersSent(res)) {
      httpAdapter.end(res);
      return;
    }

    const httpError =
      exception instanceof HttpException ? exception : undefined;
    const statusCode = httpError?.getStatus() ?? 500;
    const response = httpError?.getResponse();
    const details =
      typeof response === 'object' && statusCode < 500
        ? (response as { message?: unknown; meta?: unknown })
        : undefined;
    const raw =
      statusCode >= 500
        ? 'Internal server error'
        : typeof response === 'string'
          ? response
          : details?.message;
    const errors = (Array.isArray(raw) ? raw : [raw]).filter(
      (item): item is string => typeof item === 'string' && item.length > 0,
    );
    const message = Array.isArray(raw)
      ? 'Validation failed'
      : (errors[0] ?? 'Request failed');
    const body: ApiResponseBody = {
      success: false,
      statusCode,
      message,
      data: null,
      errors: errors.length ? errors : [message],
      meta: details?.meta ?? null,
    };
    httpAdapter.reply(res, body, statusCode);
  }
}
