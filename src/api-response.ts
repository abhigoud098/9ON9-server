import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { REDIRECT_METADATA } from '@nestjs/common/constants';
import type { Response } from 'express';
import { map } from 'rxjs';

export interface ApiResponseBody {
  success: boolean;
  statusCode: number;
  message: string;
  data: unknown;
  errors: string[];
  meta: unknown;
}

@Injectable()
export class ApiResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    if (
      context.getType() !== 'http' ||
      Reflect.hasMetadata(REDIRECT_METADATA, context.getHandler())
    ) {
      return next.handle();
    }
    const res = context.switchToHttp().getResponse<Response>();
    return next.handle().pipe(
      map((data: unknown) => {
        if (
          data instanceof StreamableFile ||
          res.headersSent ||
          res.statusCode === 204
        )
          return data;
        return {
          success: true,
          statusCode: res.statusCode,
          message: res.statusCode === 201 ? 'Created' : 'Success',
          data: data ?? null,
          errors: [],
          meta: null,
        } satisfies ApiResponseBody;
      }),
    );
  }
}
