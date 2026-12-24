import { randomBytes } from 'node:crypto';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../../prisma';
import { TokensService } from './tokens.service';

describe('Customer session tokens', () => {
  const jwt = new JwtService({
    secret: randomBytes(48),
    signOptions: { issuer: '9on9-customer' },
  });
  const findFirst = jest.fn();
  const sessions = new TokensService(jwt, {
    customerSession: { findFirst },
  } as unknown as PrismaService);

  it.each([
    { audience: 'refresh' },
    { audience: 'access', expiresIn: -1 },
    { audience: 'access', issuer: 'other' },
  ])('rejects invalid claims before a database lookup: %j', async (options) => {
    const token = jwt.sign({ sub: 1, sid: 'session' }, options);
    await expect(sessions.authenticate(token)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(findFirst).not.toHaveBeenCalled();
  });
  it('requires a live session owned by an active customer', async () => {
    const token = jwt.sign({ sub: 1, sid: 'session' }, { audience: 'access' });
    findFirst.mockResolvedValueOnce(null);
    await expect(sessions.authenticate(token)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(findFirst).toHaveBeenCalledWith({
      where: {
        id: 'session',
        userId: 1,
        expiresAt: { gt: expect.any(Date) },
        user: { status: 'Active' },
      },
      select: { id: true },
    });
  });
});
