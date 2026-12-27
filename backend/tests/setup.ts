// Test defaults so the config module can load without a .env file.
process.env.JWT_SECRET ??= 'test-secret';
