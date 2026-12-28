import { defineConfig } from 'vitest/config';

// Tests wipe their database, so never point them at the dev one.
process.env.DATABASE_URL ??= 'postgresql://schedule:schedule@localhost:5432/schedule_test';
process.env.JWT_SECRET ??= 'test-secret';

export default defineConfig({
  resolve: { conditions: ['development'] },
  test: {
    environment: 'node',
    fileParallelism: false,
    globalSetup: ['tests/migrate.ts'],
    setupFiles: ['tests/setup.ts'],
  },
});
