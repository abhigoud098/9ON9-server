import { Prisma, Restaurant, MenuItem } from '../generated/prisma/client';

export const visible: Prisma.RestaurantWhereInput = {
  isActive: true,
  service: { slug: 'food', isActive: true },
};
export const cuisines = {
  cuisines: { select: { name: true }, orderBy: { name: 'asc' as const } },
};
export function restaurantView(
  row: Restaurant & { cuisines: { name: string }[] },
) {
  const { image, rating, cuisines, deliveryFee, minimumOrder, ...rest } = row;
  return {
    ...rest,
    imageUrl: image,
    cuisines: cuisines.map((c) => c.name),
    rating: rating?.toNumber() ?? null,
    deliveryFee: deliveryFee.toFixed(2),
    minimumOrder: minimumOrder.toFixed(2),
  };
}
export function itemView(
  item: MenuItem,
  restaurantId: number,
  restaurantAvailable: boolean,
) {
  const { image, price, ...rest } = item;
  return {
    ...rest,
    restaurantId,
    imageUrl: image,
    price: price.toFixed(2),
    isOrderable: restaurantAvailable && item.isActive && item.isAvailable,
  };
}
export function pagination(
  { page, limit }: { page: number; limit: number },
  total: number,
) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}
export function windowFor({ page, limit }: { page: number; limit: number }) {
  return { skip: (page - 1) * limit, take: limit };
}
export function contains(text: string) {
  return {
    contains: text.replace(/[\\_%]/g, '\\$&'),
    mode: 'insensitive' as const,
  };
}
