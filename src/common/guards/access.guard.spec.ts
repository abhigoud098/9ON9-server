import { UnauthorizedException } from '@nestjs/common';
import { UserType } from '../types';
import type { PrismaService } from '../../prisma';
import { AccessGuard } from './access.guard';

jest.mock('../../prisma', () => ({ PrismaService: class {} }));
jest.mock('../../generated/prisma/client', () => ({
  AdminStatus: { Active: 'Active' },
  UserStatus: { Active: 'Active' },
}));

describe('AccessGuard', () => {
  it.each([UserType.User, UserType.Admin])(
    'checks current %s access on each request',
    async (type) => {
      const findUnique = jest
        .fn()
        .mockResolvedValueOnce({ status: 'Active' })
        .mockResolvedValueOnce(
          type === UserType.User ? { status: 'Blocked' } : null,
        )
        .mockResolvedValueOnce({ status: 'Active' });
      const guard = new AccessGuard({
        [type]: { findUnique },
      } as unknown as PrismaService);
      const account = { id: 1, type };

      await expect(guard.validate(account)).resolves.toBe(true);
      await expect(guard.validate(account)).rejects.toThrow(
        UnauthorizedException,
      );
      await expect(guard.validate(account)).resolves.toBe(true);
    },
  );
});
