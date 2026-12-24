import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../prisma';
import { CreateAddress, UpdateAddress } from '../dto';

const select = {
  id: true,
  name: true,
  phone: true,
  street: true,
  landmark: true,
  city: true,
  state: true,
  pincode: true,
  label: true,
  latitude: true,
  longitude: true,
  isDefault: true,
};
type Row = Prisma.AddressGetPayload<{ select: typeof select }>;
function view({ street, ...rest }: Row) {
  return { ...rest, addressLine: street };
}
function fields({ addressLine, ...data }: UpdateAddress) {
  return { ...data, street: addressLine };
}

@Injectable()
export class AddressService {
  constructor(private db: PrismaService) {}
  // Serialize default changes per customer, including the first insert.
  private locked<T>(
    userId: number,
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
      return work(tx);
    });
  }
  async list(userId: number) {
    return (
      await this.db.address.findMany({
        where: { userId },
        orderBy: [{ isDefault: 'desc' }, { id: 'asc' }],
        select,
      })
    ).map(view);
  }
  create(userId: number, { addressLine, ...input }: CreateAddress) {
    return this.locked(userId, async (tx) => {
      const existing = await tx.address.findFirst({
        where: { userId },
        select: { id: true },
      });
      return view(
        await tx.address.create({
          data: { ...input, street: addressLine, userId, isDefault: !existing },
          select,
        }),
      );
    });
  }
  async update(userId: number, id: number, input: UpdateAddress) {
    if (!Object.values(input).some((v) => v !== undefined))
      throw new BadRequestException('Provide address fields');
    return view(
      await this.db.address.update({
        where: { id, userId },
        data: fields(input),
        select,
      }),
    );
  }
  setDefault(userId: number, id: number) {
    return this.locked(userId, async (tx) => {
      const target = await tx.address.findUnique({
        where: { id, userId },
        select,
      });
      if (!target) throw new NotFoundException('Address not found');
      if (target.isDefault) return view(target);
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      return view(
        await tx.address.update({
          where: { id, userId },
          data: { isDefault: true },
          select,
        }),
      );
    });
  }
  remove(userId: number, id: number) {
    return this.locked(userId, async (tx) => {
      const removed = await tx.address.delete({
        where: { id, userId },
        select,
      });
      if (removed.isDefault) {
        const next = await tx.address.findFirst({
          where: { userId },
          orderBy: { id: 'asc' },
          select: { id: true },
        });
        if (next)
          await tx.address.update({
            where: { id: next.id, userId },
            data: { isDefault: true },
          });
      }
      return view(removed);
    });
  }
}
