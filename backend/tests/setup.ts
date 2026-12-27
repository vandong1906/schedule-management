import { afterAll } from 'vitest';
import { prisma } from '#src/db.js';

// Test defaults so the config module can load without a .env.test file.
process.env.JWT_SECRET ??= 'test-secret';

afterAll(async () => {
  await prisma.$disconnect();
});
