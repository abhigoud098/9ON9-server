import type { PrismaClient } from '../src/generated/prisma/client';
import { restaurants, services } from './catalog-data';

const image = (name: string) =>
  'https://placehold.co/800x600/png?text=' +
  encodeURIComponent('DEMO - ' + name);

export async function seedCatalog(db: PrismaClient) {
  await db.$transaction(
    async (tx) => {
      for (const [index, [name, icon, description]] of services.entries()) {
        const slug = name.toLowerCase();
        const isActive = slug === 'food';
        const data = {
          name,
          slug,
          icon,
          description: isActive ? description : description + ' (Coming Soon)',
          displayOrder: index + 1,
          isActive,
        };
        await tx.service.upsert({
          where: { slug },
          create: data,
          update: data,
        });
      }
      const { id: serviceId } = await tx.service.findUniqueOrThrow({
        where: { slug: 'food' },
      });
      for (const [index, fixture] of restaurants.entries()) {
        const { name, minutes, fee, minimum, cuisines, menu, ...details } =
          fixture;
        const slug = name.toLowerCase().replaceAll(' ', '-');
        const data = {
          ...details,
          name,
          slug,
          serviceId,
          description:
            'Fictional demo restaurant serving ' + cuisines.join(' and ') + '.',
          image: image(name),
          address: index + 1 + ' Prototype Lane, Demo City',
          estimatedDeliveryMinutes: minutes,
          deliveryFee: fee,
          minimumOrder: minimum,
          isActive: true,
          isAvailable: index !== 4,
        };
        const { id: restaurantId } = await tx.restaurant.upsert({
          where: { slug },
          create: data,
          update: data,
        });
        await tx.restaurantCuisine.deleteMany({
          where: { restaurantId, name: { notIn: cuisines } },
        });
        await tx.restaurantCuisine.createMany({
          data: cuisines.map((name) => ({ restaurantId, name })),
          skipDuplicates: true,
        });
        for (const [position, [name, dishes]] of Object.entries(
          menu,
        ).entries()) {
          const category = {
            restaurantId,
            name,
            displayOrder: position + 1,
            isActive: true,
          };
          const { id: categoryId } = await tx.menuCategory.upsert({
            where: { restaurantId_name: { restaurantId, name } },
            create: category,
            update: category,
          });
          for (const [
            offset,
            [name, price, isVegetarian, description],
          ] of dishes.entries()) {
            const item = {
              categoryId,
              name,
              price,
              isVegetarian,
              description,
              image: image(name),
              isActive: true,
              isAvailable: !(position === 0 && offset === 2),
            };
            await tx.menuItem.upsert({
              where: { categoryId_name: { categoryId, name } },
              create: item,
              update: item,
            });
          }
        }
      }
    },
    { timeout: 60000 },
  );
}
