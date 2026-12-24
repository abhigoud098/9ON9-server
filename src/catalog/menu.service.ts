import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma';
import { MenuQuery, SearchQuery } from './query.dto';
import { contains, itemView, pagination, visible, windowFor } from './views';

const category = {
  select: { restaurant: { select: { id: true, isAvailable: true } } },
};
type WithRestaurant = Prisma.MenuItemGetPayload<{
  include: { category: typeof category };
}>;
function detail({ category: { restaurant }, ...item }: WithRestaurant) {
  return itemView(item, restaurant.id, restaurant.isAvailable);
}
function filters({ q, vegetarian }: MenuQuery): Prisma.MenuItemWhereInput {
  return {
    isActive: true,
    isVegetarian: vegetarian,
    OR: q ? [{ name: contains(q) }, { description: contains(q) }] : undefined,
  };
}
const activeCategory = { isActive: true, restaurant: visible };
@Injectable()
export class MenuService {
  constructor(private readonly db: PrismaService) {}
  private async restaurant(id: number) {
    const restaurant = await this.db.restaurant.findFirst({
      where: { id, ...visible },
      select: { id: true, isAvailable: true },
    });
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return restaurant;
  }
  async categories(restaurantId: number) {
    await this.restaurant(restaurantId);
    return this.db.menuCategory.findMany({
      where: { restaurantId, isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
    });
  }
  async grouped(restaurantId: number, query: MenuQuery) {
    const restaurant = await this.restaurant(restaurantId);
    if (query.available && !restaurant.isAvailable) return [];
    const rows = await this.db.menuCategory.findMany({
      where: { restaurantId, isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }],
      include: {
        items: {
          where: {
            ...filters(query),
            isAvailable: restaurant.isAvailable ? query.available : undefined,
          },
          orderBy: { id: 'asc' },
        },
      },
    });
    return rows
      .filter((row) => row.items.length)
      .map(({ items, ...group }) => ({
        ...group,
        items: items.map((item) =>
          itemView(item, restaurantId, restaurant.isAvailable),
        ),
      }));
  }
  async get(id: number) {
    const item = await this.db.menuItem.findFirst({
      where: { id, isActive: true, category: activeCategory },
      include: { category },
    });
    if (!item) throw new NotFoundException('Menu item not found');
    return detail(item);
  }
  async search(query: SearchQuery) {
    const where: Prisma.MenuItemWhereInput = {
      ...filters(query),
      category: activeCategory,
    };
    if (query.available === true) {
      where.isAvailable = true;
      where.category = {
        isActive: true,
        restaurant: { ...visible, isAvailable: true },
      };
    } else if (query.available === false) {
      where.AND = {
        OR: [
          { isAvailable: false },
          { category: { restaurant: { isAvailable: false } } },
        ],
      };
    }
    const [total, rows] = await this.db.$transaction(
      [
        this.db.menuItem.count({ where }),
        this.db.menuItem.findMany({
          where,
          ...windowFor(query),
          orderBy: [{ name: 'asc' }, { id: 'asc' }],
          include: { category },
        }),
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    return { items: rows.map(detail), meta: pagination(query, total) };
  }
}
