import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma';
import { RestaurantQuery } from './query.dto';
import {
  contains,
  cuisines,
  pagination,
  restaurantView,
  visible,
  windowFor,
} from './views';

@Injectable()
export class RestaurantsService {
  constructor(private readonly db: PrismaService) {}
  async list(query: RestaurantQuery) {
    const { q, cuisine, available, minRating, sortBy, direction } = query;
    const where: Prisma.RestaurantWhereInput = {
      ...visible,
      isAvailable: available,
      rating: minRating === undefined ? undefined : { gte: minRating },
      cuisines: cuisine
        ? { some: { name: { equals: cuisine, mode: 'insensitive' } } }
        : undefined,
      OR: q
        ? [{ name: contains(q) }, { cuisines: { some: { name: contains(q) } } }]
        : undefined,
    };
    const sort: Prisma.RestaurantOrderByWithRelationInput =
      sortBy === 'deliveryTime'
        ? { estimatedDeliveryMinutes: direction ?? 'asc' }
        : { rating: { sort: direction ?? 'desc', nulls: 'last' } };
    const [total, rows] = await this.db.$transaction(
      [
        this.db.restaurant.count({ where }),
        this.db.restaurant.findMany({
          where,
          ...windowFor(query),
          orderBy: [sort, { id: 'asc' }],
          include: cuisines,
        }),
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    return { items: rows.map(restaurantView), meta: pagination(query, total) };
  }
  async get(id: number) {
    const row = await this.db.restaurant.findFirst({
      where: { ...visible, id },
      include: cuisines,
    });
    if (!row) throw new NotFoundException('Restaurant not found');
    return restaurantView(row);
  }
}
