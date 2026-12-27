import 'dotenv/config'; // load backend/.env so tests use the same DATABASE_URL as Prisma
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { conditions: ['development'] },
  test: {
    environment: 'node',
    fileParallelism: false,
    setupFiles: ['tests/setup.ts'],
  },
});
