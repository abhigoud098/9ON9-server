import {
  applyDecorators,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  Type,
  UseGuards,
  UseInterceptors,
  ValidationPipe,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiExtraModels,
  ApiOperation,
  ApiResponse,
  getSchemaPath,
} from '@nestjs/swagger';
import { catchError } from 'rxjs';
import { CustomerJwtGuard } from './auth/guards';

export function validationPipe() {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    forbidUnknownValues: true,
    stopAtFirstError: true,
  });
}
@Injectable()
class CustomerHttpInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler) {
    ctx.switchToHttp().getResponse().setHeader('Cache-Control', 'no-store');
    return next.handle().pipe(
      catchError((error) => {
        switch (error.code) {
          case 'P2002':
            throw new ConflictException(
              error.meta?.target?.includes('mobile')
                ? 'Phone already registered'
                : 'Duplicate record',
            );
          case 'P2025':
            throw new NotFoundException('Record not found');
          case 'P2003':
            throw new ConflictException('Record is still in use');
          case 'P2020':
            throw new BadRequestException('Invalid identifier');
          default:
            throw error;
        }
      }),
    );
  }
}
export function Protected() {
  return applyDecorators(UseGuards(CustomerJwtGuard), ApiBearerAuth());
}
export function Endpoint(
  summary: string,
  model: Type,
  status = 200,
  list = false,
) {
  const ref = { $ref: getSchemaPath(model) };
  return applyDecorators(
    UseInterceptors(CustomerHttpInterceptor),
    ApiOperation({ summary }),
    ApiExtraModels(model),
    ApiResponse({
      status,
      schema: list ? { type: 'array', items: ref } : ref,
    }),
    ApiResponse({ status: 400, description: 'Invalid request' }),
    ApiResponse({ status: 401, description: 'Invalid credentials or session' }),
  );
}
