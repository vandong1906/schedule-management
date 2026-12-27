import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'vitest/config';

// Tests run against their own database (backend/.env.test), never the dev one.
// override:false means a DATABASE_URL already in the environment (e.g. CI) wins.
loadEnv({ path: '.env.test', override: false, quiet: true });
// Fallback so config.ts can load with no .env.test (e.g. CI); set before any import of config.
process.env.JWT_SECRET ??= 'test-secret';

export default defineConfig({
  resolve: { conditions: ['development'] },
  test: {
    environment: 'node',
    fileParallelism: false,
    setupFiles: ['tests/setup.ts'],
  },
});
