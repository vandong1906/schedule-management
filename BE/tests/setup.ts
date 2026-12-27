// Test defaults so the config module can load without a .env file.
process.env.JWT_SECRET ??= 'test-secret';
process.env.DATABASE_URL ??= 'postgresql://schedule:schedule@localhost:5432/schedule_test';
