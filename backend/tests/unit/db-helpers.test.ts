import { createPrismaClient } from '../../src/lib/prisma';
import { getTestDatabaseUrl } from '../helpers/db';

describe('database helpers', () => {
  const originalEnv = process.env;

  afterEach(() => {
    process.env = originalEnv;
  });

  it('rejects non-test TEST_DATABASE_URL to protect dev/prod data', () => {
    process.env = {
      ...originalEnv,
      TEST_DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/ticket_booking_dev',
    };

    expect(() => getTestDatabaseUrl()).toThrow(/non-test database/i);
  });

  it('uses DATABASE_URL when it points to a test database', () => {
    process.env = {
      ...originalEnv,
      TEST_DATABASE_URL: undefined,
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/ticket_booking_test',
    };

    expect(getTestDatabaseUrl()).toBe(
      'postgresql://postgres:postgres@localhost:5432/ticket_booking_test',
    );
  });

  it('falls back to localhost:5433 test DB when DATABASE_URL is a dev DB', () => {
    process.env = {
      ...originalEnv,
      TEST_DATABASE_URL: undefined,
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/ticket_booking_dev',
    };

    expect(getTestDatabaseUrl()).toBe(
      'postgresql://postgres:postgres@localhost:5433/ticket_booking_test',
    );
  });

  it('creates a PrismaClient with or without an explicit URL', () => {
    const defaultClient = createPrismaClient();
    const overrideClient = createPrismaClient(
      'postgresql://postgres:postgres@localhost:5433/ticket_booking_test',
    );

    expect(defaultClient).toBeDefined();
    expect(overrideClient).toBeDefined();
  });
});
