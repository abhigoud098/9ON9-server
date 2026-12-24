import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { CartService } from './cart.service';

@Injectable()
export class CheckoutService {
  constructor(private carts: CartService) {}
  preview(userId: number, addressId: number) {
    return this.carts.locked(userId, (tx) =>
      this.summary(tx, userId, addressId),
    );
  }
  async summary(
    tx: Prisma.TransactionClient,
    userId: number,
    addressId: number,
  ) {
    // Freeze availability and prices until this checkout transaction commits.
    await tx.$queryRaw`SELECT m.id FROM cart c JOIN cart_item i ON i.cart_id=c.id
 JOIN menu_item m ON m.id=i.menu_item_id JOIN menu_category k ON k.id=m.category_id
 JOIN restaurant r ON r.id=c.restaurant_id JOIN service s ON s.id=r.service_id
 WHERE c.user_id=${userId} FOR SHARE OF m,k,r,s`;
    const cart = await this.carts.read(userId, tx);
    if (!cart.restaurantId || !cart.items.length)
      throw new ConflictException('Cart is empty');
    const address = await tx.address.findUnique({
      where: { id: addressId, userId },
      select: {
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
      },
    });
    if (!address) throw new NotFoundException('Delivery address not found');
    if (cart.items.some((i) => !i.isOrderable))
      throw new ConflictException('Dish or restaurant unavailable');
    if (new Prisma.Decimal(cart.subtotal).lt(cart.minimumOrder))
      throw new ConflictException('Restaurant minimum order not met');
    if (new Prisma.Decimal(cart.total).gte('10000000000'))
      throw new ConflictException('Order total exceeds supported limit');
    const { street, ...recipient } = address;
    return {
      ...cart,
      restaurantId: cart.restaurantId,
      deliveryAddress: { ...recipient, addressLine: street },
    };
  }
}
