import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { OrderStatus, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma';
import { CartService } from './cart.service';
import { CheckoutService } from './checkout.service';
import { PlaceOrder } from './dto';

const include = {
  items: { orderBy: { id: 'asc' as const } },
  history: {
    select: { status: true, createdAt: true, simulated: true },
    orderBy: { id: 'asc' as const },
  },
};
type Detail = Prisma.OrderGetPayload<{ include: typeof include }>;

function view(order: Detail) {
  const {
    id,
    orderNumber,
    restaurantId,
    deliveryAddress,
    createdAt,
    status,
    paymentMethod,
    paymentStatus,
    history,
  } = order;
  return {
    id,
    orderNumber,
    restaurantId,
    deliveryAddress,
    createdAt,
    status,
    paymentMethod,
    paymentStatus,
    history,
    demo: true,
    currency: 'INR',
    subtotal: order.subtotal.toFixed(2),
    deliveryFee: order.deliveryFee.toFixed(2),
    total: order.total.toFixed(2),
    items: order.items.map(
      ({ id, menuItemId, name, price, quantity, subtotal }) => ({
        id,
        menuItemId,
        name,
        unitPrice: price.toFixed(2),
        quantity,
        subtotal: subtotal.toFixed(2),
      }),
    ),
  };
}

export const transitions: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY_FOR_PICKUP'],
  READY_FOR_PICKUP: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

@Injectable()
export class OrdersService {
  constructor(
    private db: PrismaService,
    private carts: CartService,
    private checkout: CheckoutService,
  ) {}
  place(userId: number, input: PlaceOrder, key: string) {
    if (!key || !/^[A-Za-z0-9._:-]{8,128}$/.test(key))
      throw new BadRequestException(
        'Idempotency-Key must contain 8-128 letters, digits or ._:-',
      );
    const { addressId, paymentMethod, simulateFailure = false } = input;
    if (simulateFailure && paymentMethod !== 'ONLINE')
      throw new BadRequestException(
        'Only demo online payments can simulate failure',
      );
    return this.carts.locked(userId, async (tx) => {
      const prior = await tx.order.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey: key } },
        include,
      });
      if (prior) {
        if (
          prior.addressId !== addressId ||
          prior.paymentMethod !== paymentMethod ||
          (prior.paymentStatus === 'FAILED') !== simulateFailure
        )
          throw new ConflictException(
            'Idempotency key already used for another request',
          );
        return view(prior);
      }
      const summary = await this.checkout.summary(tx, userId, addressId);
      const { restaurantId, deliveryAddress, subtotal, deliveryFee, total } =
        summary;
      const events: { status: OrderStatus; simulated: boolean }[] = [
        { status: 'PLACED', simulated: false },
      ];
      if (simulateFailure)
        events.push({ status: 'CANCELLED', simulated: true });
      const order = await tx.order.create({
        data: {
          userId,
          addressId,
          restaurantId,
          deliveryAddress,
          subtotal,
          deliveryFee,
          total,
          paymentMethod,
          paymentStatus: simulateFailure
            ? 'FAILED'
            : paymentMethod === 'COD'
              ? 'PENDING'
              : 'PAID',
          status: simulateFailure ? 'CANCELLED' : 'PLACED',
          idempotencyKey: key,
          orderNumber: '9ON9-' + randomBytes(7).toString('hex').toUpperCase(),
          items: {
            create: summary.items.map(
              ({ menuItemId, name, quantity, unitPrice, subtotal }) => ({
                menuItemId,
                name,
                quantity,
                price: unitPrice,
                subtotal,
              }),
            ),
          },
          history: { create: events },
        },
        include,
      });
      if (!simulateFailure) await tx.cart.delete({ where: { userId } });
      return view(order);
    });
  }
  async list(userId: number) {
    return (
      await this.db.order.findMany({
        where: { userId },
        orderBy: { id: 'desc' },
        include,
      })
    ).map(view);
  }
  async get(userId: number, id: number) {
    const order = await this.db.order.findUnique({
      where: { id, userId },
      include,
    });
    if (!order) throw new NotFoundException('Order not found');
    return view(order);
  }
  async status(userId: number, id: number) {
    const { orderNumber, status, history } = await this.get(userId, id);
    return { id, orderNumber, status, history, demo: true };
  }
  change(userId: number, id: number, status: OrderStatus, simulated: boolean) {
    return this.carts.locked(userId, async (tx) => {
      const current = await tx.order.findUnique({
        where: { id, userId },
        select: { status: true },
      });
      if (!current) throw new NotFoundException('Order not found');
      if (
        (!simulated && status !== 'CANCELLED') ||
        !transitions[current.status].includes(status)
      )
        throw new ConflictException(
          'Order cannot move from ' + current.status + ' to ' + status,
        );
      return view(
        await tx.order.update({
          where: { id, userId, status: current.status },
          data: {
            status,
            paymentStatus: status === 'DELIVERED' ? 'PAID' : undefined,
            history: { create: { status, simulated } },
          },
          include,
        }),
      );
    });
  }
}
