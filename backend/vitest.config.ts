import { defineConfig } from 'vitest/config';

// Tests wipe their database, so they use their own (schedule_test), never the dev one from .env.
// Values already in the environment (e.g. CI) win. Set before any import of config.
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
