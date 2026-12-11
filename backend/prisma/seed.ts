import 'dotenv/config';
import { EventCategory, PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { z } from 'zod';

const seedEnvSchema = z.object({
  ADMIN_EMAIL: z.string().trim().email('ADMIN_EMAIL must be a valid email').toLowerCase(),
  ADMIN_PASSWORD: z.string().min(8, 'ADMIN_PASSWORD must be at least 8 characters'),
});

interface SampleEventSeed {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  daysFromNow: number;
  ticketPriceCents: number;
  seatsAvailable: number;
}

const SAMPLE_EVENTS: SampleEventSeed[] = [
  {
    code: 'CONF-2026',
    name: 'Global TypeScript Summit',
    venue: 'Bengaluru International Convention Centre',
    category: 'CONFERENCE',
    daysFromNow: 14,
    ticketPriceCents: 19900,
    seatsAvailable: 120,
  },
  {
    code: 'ROCK-2026',
    name: 'Midnight Electric Live',
    venue: 'Palace Grounds Arena',
    category: 'CONCERT',
    daysFromNow: 21,
    ticketPriceCents: 14900,
    seatsAvailable: 200,
  },
  {
    code: 'SPORT-2026',
    name: 'City Premier Cup Final',
    venue: 'Kanteerava Stadium',
    category: 'SPORTS',
    daysFromNow: 30,
    ticketPriceCents: 9900,
    seatsAvailable: 350,
  },
  {
    code: 'THEATRE-2026',
    name: 'The Glass Orchestra',
    venue: 'Ranga Shankara Theatre',
    category: 'THEATRE',
    daysFromNow: 35,
    ticketPriceCents: 7500,
    seatsAvailable: 80,
  },
];

/** Idempotently seeds the admin user from env vars and sample upcoming events. */
export async function seedDatabase(
  prisma: PrismaClient,
  rawEnv: Record<string, string | undefined>,
): Promise<void> {
  const parsed = seedEnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid seed configuration: ${issues}`);
  }

  const passwordHash = await bcrypt.hash(parsed.data.ADMIN_PASSWORD, 10);

  await prisma.user.upsert({
    where: { email: parsed.data.ADMIN_EMAIL },
    update: {
      name: 'Admin',
      passwordHash,
      role: 'ADMIN',
    },
    create: {
      name: 'Admin',
      email: parsed.data.ADMIN_EMAIL,
      passwordHash,
      role: 'ADMIN',
    },
  });

  const now = Date.now();
  for (const sample of SAMPLE_EVENTS) {
    const startsAt = new Date(now + sample.daysFromNow * 24 * 60 * 60 * 1000);
    await prisma.event.upsert({
      where: { code: sample.code },
      update: {
        name: sample.name,
        venue: sample.venue,
        category: sample.category,
        startsAt,
        ticketPriceCents: sample.ticketPriceCents,
      },
      create: {
        code: sample.code,
        name: sample.name,
        venue: sample.venue,
        category: sample.category,
        startsAt,
        ticketPriceCents: sample.ticketPriceCents,
        seatsAvailable: sample.seatsAvailable,
      },
    });
  }
}

/* istanbul ignore next */
if (require.main === module) {
  const prisma = new PrismaClient();
  seedDatabase(prisma, process.env)
    .then(async () => {
      await prisma.$disconnect();
      console.log('Database seeded successfully');
    })
    .catch(async (err: unknown) => {
      console.error('Seed failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}

