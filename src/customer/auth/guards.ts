import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { RedisService } from '../../redis';
import { TokensService } from './tokens.service';

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest().customer,
);

@Injectable()
export class CustomerJwtGuard implements CanActivate {
  constructor(private tokens: TokensService) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization ?? '');
    if (!match) throw new UnauthorizedException();
    req.customer = await this.tokens.authenticate(match[1]);
    return true;
  }
}

@Injectable()
export class AuthRateGuard implements CanActivate {
  constructor(private redis: RedisService) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const key = '9on9:auth:' + ctx.getHandler().name + ':' + req.ip;
    const count = await this.redis.incrementAuthAttempts(key);
    if (count > 10)
      throw new HttpException('Too many attempts. Try again later.', 429);
    return true;
  }
}
