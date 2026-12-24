import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client';
import { seedCatalog } from './catalog-seed';

const db = new PrismaClient();
seedCatalog(db)
  .then(() =>
    console.log(
      'Fictional 9ON9 catalog seeded. Prices and estimates are simulated.',
    ),
  )
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
