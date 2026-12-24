import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { compare, hash, truncates } from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma';
import { Login, Register } from '../dto';

import { TokensService } from './tokens.service';

@Injectable()
export class CustomerAuthService {
  private readonly dummy = hash(randomBytes(32).toString('hex'), 12);
  constructor(
    private db: PrismaService,
    private sessions: TokensService,
  ) {}
  private validate(password: string) {
    if (truncates(password))
      throw new BadRequestException('Password exceeds 72 UTF-8 bytes');
  }
  async register(input: Register) {
    this.validate(input.password);
    const passwordHash = await hash(input.password, 12);
    return this.db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          mobile: input.phone,
          firstname: input.name,
          lastname: '',
          meta: { create: { passwordHash } },
        },
        select: { id: true },
      });
      return this.sessions.create(tx, user.id);
    });
  }
  async login({ phone, password }: Login) {
    this.validate(password);
    const user = await this.db.user.findUnique({
      where: { mobile: phone },
      select: {
        id: true,
        status: true,
        meta: { select: { passwordHash: true } },
      },
    });
    const stored = user?.meta?.passwordHash;
    const valid = await compare(
      password,
      stored?.startsWith('$2') ? stored : await this.dummy,
    );
    if (!user || user.status !== 'Active' || !stored || !valid)
      throw new UnauthorizedException('Invalid phone or password');
    return this.sessions.create(this.db, user.id);
  }
}
