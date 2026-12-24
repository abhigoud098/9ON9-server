import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma';

type Claims = { sub: number; sid: string };
const digest = (value: string) =>
  createHash('sha256').update(value).digest('hex');

@Injectable()
export class TokensService {
  constructor(
    private jwt: JwtService,
    private db: PrismaService,
  ) {}
  private pair(claims: Claims) {
    const sign = (audience: string, expiresIn: number) =>
      this.jwt.sign(claims, { audience, expiresIn, jwtid: randomUUID() });
    return {
      accessToken: sign('access', 900),
      refreshToken: sign('refresh', 30 * 86400),
    };
  }
  private verify(token: string, audience: 'access' | 'refresh'): Claims {
    try {
      const { sub, sid } = this.jwt.verify<Claims>(token, {
        audience,
        algorithms: ['HS256'],
        issuer: '9on9-customer',
      });
      if (!Number.isSafeInteger(sub) || typeof sid !== 'string')
        throw new UnauthorizedException();
      return { sub, sid };
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
  private stored(refreshToken: string) {
    return {
      refreshHash: digest(refreshToken),
      expiresAt: new Date(Date.now() + 30 * 86400000),
    };
  }
  async create(db: Prisma.TransactionClient, userId: number) {
    const id = randomUUID();
    const pair = this.pair({ sub: userId, sid: id });
    await db.customerSession.create({
      data: { id, userId, ...this.stored(pair.refreshToken) },
    });
    return pair;
  }
  private active({ sub, sid }: Claims) {
    return {
      id: sid,
      userId: sub,
      expiresAt: { gt: new Date() },
      user: { status: 'Active' as const },
    };
  }
  async authenticate(token: string) {
    const claims = this.verify(token, 'access');
    const session = await this.db.customerSession.findFirst({
      where: this.active(claims),
      select: { id: true },
    });
    if (!session) throw new UnauthorizedException();
    return claims;
  }
  async rotate(token: string) {
    const claims = this.verify(token, 'refresh');
    const pair = this.pair(claims);
    // A conditional write allows only one caller to consume this token.
    const { count } = await this.db.customerSession.updateMany({
      where: { ...this.active(claims), refreshHash: digest(token) },
      data: this.stored(pair.refreshToken),
    });
    if (!count) throw new UnauthorizedException('Invalid or expired token');
    return pair;
  }
  async logout({ sub, sid }: Claims) {
    await this.db.customerSession.deleteMany({
      where: { id: sid, userId: sub },
    });
    return { revoked: true };
  }
}
