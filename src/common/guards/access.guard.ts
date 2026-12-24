import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthenticatedUser, UserType } from '../types';
import { PrismaService } from '../../prisma';
import { AdminStatus, UserStatus } from '../../generated/prisma/client';

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthenticatedUser | undefined;
    if (!user) return false;
    return await this.validate(user);
  }

  async validate(user: AuthenticatedUser) {
    const query = { where: { id: user.id }, select: { status: true } };
    if (user.type === UserType.User) {
      const account = await this.prisma.user.findUnique(query);
      if (account?.status === UserStatus.Active) return true;
    } else if (user.type === UserType.Admin) {
      const account = await this.prisma.admin.findUnique(query);
      if (account?.status === AdminStatus.Active) return true;
    }

    throw new UnauthorizedException();
  }
}
