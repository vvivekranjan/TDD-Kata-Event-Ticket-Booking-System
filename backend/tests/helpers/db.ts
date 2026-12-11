import { PrismaClient } from '@prisma/client';
import { createPrismaClient } from '../../src/lib/prisma';

const DEFAULT_TEST_DATABASE_URL =
  'postgresql://postgres:postgres@localhost:5433/ticket_booking_test';

/** Resolves the test database URL and prevents accidental use against non-test databases. */
export function getTestDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) {
    if (!process.env.TEST_DATABASE_URL.toLowerCase().includes('test')) {
      throw new Error(
        `Refusing to run test DB helpers against non-test database: ${process.env.TEST_DATABASE_URL}`,
      );
    }
    return process.env.TEST_DATABASE_URL;
  }

  if (process.env.DATABASE_URL?.toLowerCase().includes('test')) {
    return process.env.DATABASE_URL;
  }

  return DEFAULT_TEST_DATABASE_URL;
}

/** Creates a PrismaClient connected to the test database. */
export function createTestPrismaClient(): PrismaClient {
  return createPrismaClient(getTestDatabaseUrl());
}

/** Truncates all application tables before each integration test. */
export async function resetDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "Booking", "Event", "User" RESTART IDENTITY CASCADE',
  );
}
