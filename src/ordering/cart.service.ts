import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma';
import { visible } from '../catalog/views';
import { AddItem } from './dto';

type Tx = Prisma.TransactionClient;
const include = {
  restaurant: { include: { service: true } },
  items: {
    orderBy: { id: 'asc' as const },
    include: { menuItem: { include: { category: true } } },
  },
};
type Cart = Prisma.CartGetPayload<{ include: typeof include }>;
const zero = new Prisma.Decimal(0);
export function calculate(cart: Cart | null) {
  const restaurant = cart?.restaurant;
  const accepting =
    restaurant?.isActive &&
    restaurant.isAvailable &&
    restaurant.service.isActive &&
    restaurant.service.slug === 'food';
  let subtotal = zero;
  const items = (cart?.items ?? []).map(({ id, quantity, menuItem: item }) => {
    const amount = item.price.times(quantity);
    subtotal = subtotal.plus(amount);
    return {
      id,
      menuItemId: item.id,
      name: item.name,
      quantity,
      unitPrice: item.price.toFixed(2),
      subtotal: amount.toFixed(2),
      isOrderable: Boolean(
        accepting &&
        item.category.restaurantId === restaurant?.id &&
        item.category.isActive &&
        item.isActive &&
        item.isAvailable,
      ),
    };
  });
  const fee = items.length && restaurant ? restaurant.deliveryFee : zero;
  return {
    demo: true,
    currency: 'INR',
    restaurantId: restaurant?.id ?? null,
    items,
    subtotal: subtotal.toFixed(2),
    minimumOrder: (restaurant?.minimumOrder ?? zero).toFixed(2),
    deliveryFee: fee.toFixed(2),
    total: subtotal.plus(fee).toFixed(2),
  };
}
export function checkQuantity(quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999)
    throw new ConflictException('Quantity must be between 1 and 999');
}

@Injectable()
export class CartService {
  constructor(private db: PrismaService) {}
  // All mutations, checkout and address deletion take the customer lock first.
  locked<T>(userId: number, work: (tx: Tx) => Promise<T>) {
    return this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id=${userId} FOR UPDATE`;
      return work(tx);
    });
  }
  async read(userId: number, db: Tx = this.db) {
    return calculate(await db.cart.findUnique({ where: { userId }, include }));
  }
  private async restaurantFor(tx: Tx, menuItemId: number) {
    const item = await tx.menuItem.findUnique({
      where: {
        id: menuItemId,
        isActive: true,
        isAvailable: true,
        category: {
          isActive: true,
          restaurant: { ...visible, isAvailable: true },
        },
      },
      select: { category: { select: { restaurantId: true } } },
    });
    if (!item) throw new ConflictException('Dish or restaurant unavailable');
    return item.category.restaurantId;
  }
  add(userId: number, { quantity, menuItemId }: AddItem) {
    return this.locked(userId, async (tx) => {
      const restaurantId = await this.restaurantFor(tx, menuItemId);
      const cart = await tx.cart.upsert({
        where: { userId },
        create: { restaurantId, userId },
        update: {},
      });
      if (cart.restaurantId !== restaurantId)
        throw new ConflictException(
          'Confirm and clear the cart before changing restaurants',
        );
      const cartId = cart.id;
      const line = await tx.cartItem.upsert({
        where: { cartId_menuItemId: { cartId, menuItemId } },
        create: { cartId, menuItemId, quantity },
        update: { quantity: { increment: quantity } },
      });
      checkQuantity(line.quantity);
      return this.read(userId, tx);
    });
  }
  change(userId: number, id: number, quantity?: number) {
    return this.locked(userId, async (tx) => {
      const line = await tx.cartItem.findFirst({
        where: { id, cart: { userId } },
        include: { cart: true },
      });
      if (!line) throw new NotFoundException('Cart item not found');
      if (quantity === undefined) {
        await tx.cartItem.delete({ where: { id } });
        if (!(await tx.cartItem.count({ where: { cartId: line.cartId } })))
          await tx.cart.delete({ where: { userId } });
      } else {
        checkQuantity(quantity);
        if (
          (await this.restaurantFor(tx, line.menuItemId)) !==
          line.cart.restaurantId
        )
          throw new ConflictException('Dish changed restaurants');
        await tx.cartItem.update({ where: { id }, data: { quantity } });
      }
      return this.read(userId, tx);
    });
  }
  clear(userId: number) {
    return this.locked(userId, async (tx) => {
      await tx.cart.deleteMany({ where: { userId } });
      return calculate(null);
    });
  }
}
