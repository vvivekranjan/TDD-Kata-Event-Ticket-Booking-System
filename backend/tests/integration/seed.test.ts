import bcrypt from 'bcrypt';
import { seedDatabase } from '../../prisma/seed';
import { createTestPrismaClient, resetDatabase } from '../helpers/db';

describe('prisma seed script', () => {
  const prisma = createTestPrismaClient();

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates admin from env vars and sample events idempotently', async () => {
    const env = {
      ADMIN_EMAIL: '  Admin@Example.COM  ',
      ADMIN_PASSWORD: 'AdminPassword123!',
    };

    await seedDatabase(prisma, env);
    await seedDatabase(prisma, env);

    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
    expect(admins).toHaveLength(1);
    expect(admins[0].email).toBe('admin@example.com');
    expect(await bcrypt.compare('AdminPassword123!', admins[0].passwordHash)).toBe(true);

    const events = await prisma.event.findMany();
    expect(events.length).toBeGreaterThanOrEqual(4);
  });

  it('throws when ADMIN_EMAIL or ADMIN_PASSWORD is missing or invalid', async () => {
    await expect(seedDatabase(prisma, {})).rejects.toThrow(/ADMIN_EMAIL|ADMIN_PASSWORD/i);
    await expect(
      seedDatabase(prisma, { ADMIN_EMAIL: 'bad-email', ADMIN_PASSWORD: 'short' }),
    ).rejects.toThrow();
  });
});
