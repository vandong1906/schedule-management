import { PrismaPg } from '@prisma/adapter-pg';
import { config } from '#src/config.js';
import { PrismaClient } from '#src/generated/prisma/client.js';

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: config.databaseUrl }),
});
