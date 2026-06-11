// Jest setup. Replace DATABASE_URL with a test DB if available; otherwise
// tests that touch DB should be skipped or use mocks. Phase 6 adds full
// integration test infrastructure.

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
process.env.REFRESH_TOKEN_PEPPER = 'test-pepper';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'mysql://orm_app:test@localhost:3306/orm_test';
process.env.REDIS_URL = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379/1';
