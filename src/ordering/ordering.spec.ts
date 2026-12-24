import { ConflictException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { calculate, checkQuantity } from './cart.service';
import { transitions } from './orders.service';
import { demoEnabled } from './controllers';
import { contains, pagination, windowFor } from '../catalog/views';

describe('Cart rules', () => {
  it.each([0, 1.2, 1000, -1])(
    'rejects invalid aggregate quantity %s',
    (value) => {
      expect(() => checkQuantity(value)).toThrow(ConflictException);
    },
  );
  it('charges delivery once and uses exact decimal multiplication', () => {
    const row = {
      quantity: 3,
      menuItem: {
        price: new Prisma.Decimal('12.35'),
        isActive: true,
        isAvailable: true,
        category: { restaurantId: 1, isActive: true },
      },
    };
    const cart = {
      restaurant: {
        id: 1,
        isActive: true,
        isAvailable: true,
        service: { slug: 'food', isActive: true },
        deliveryFee: new Prisma.Decimal('9.50'),
      },
      items: [row, row],
    };
    const result = calculate(cart as Parameters<typeof calculate>[0]);
    expect(result).toMatchObject({
      deliveryFee: '9.50',
      subtotal: '74.10',
      total: '83.60',
    });
    expect(result.items[0].isOrderable).toBe(true);
    row.menuItem.category.restaurantId = 2;
    expect(
      calculate(cart as Parameters<typeof calculate>[0]).items[0].isOrderable,
    ).toBe(false);
    expect(calculate(null).total).toBe('0.00');
  });
});
describe('Order lifecycle', () => {
  it('allows cancellation only before preparation and prevents terminal changes', () => {
    expect(
      Object.keys(transitions).filter((s) =>
        transitions[s as keyof typeof transitions].includes('CANCELLED'),
      ),
    ).toEqual(['PLACED', 'CONFIRMED']);
    expect(transitions.DELIVERED).toEqual([]);
    expect(transitions.CANCELLED).toEqual([]);
    expect(transitions.PLACED).not.toContain('DELIVERED');
  });
  it('disables the operator route in production and without a configured key', () => {
    const saved = process.env;
    try {
      process.env = {
        ...saved,
        NODE_ENV: 'development',
        APP_ENV: 'test',
        DEMO_ORDER_KEY: '',
      };
      expect(demoEnabled()).toBe(false);
      process.env.DEMO_ORDER_KEY = 'x'.repeat(32);
      expect(demoEnabled()).toBe(true);
      process.env.APP_ENV = 'production';
      expect(demoEnabled()).toBe(false);
      process.env.APP_ENV = 'test';
      process.env.NODE_ENV = 'production';
      expect(demoEnabled()).toBe(false);
    } finally {
      process.env = saved;
    }
  });
});
describe('Catalog', () => {
  it('calculates page boundaries and escapes SQL pattern characters', () => {
    const query = { page: 2, limit: 3 };
    expect(windowFor(query)).toEqual({ skip: 3, take: 3 });
    expect(pagination(query, 7).totalPages).toBe(3);
    expect(contains('20%_').contains).toBe('20\\%\\_');
  });
});
