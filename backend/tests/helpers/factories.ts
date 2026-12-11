import {
  Booking,
  BookingStatus,
  Event,
  EventCategory,
  PrismaClient,
  Role,
  User,
} from '@prisma/client';

let sequence = 0;

function nextId(): number {
  sequence += 1;
  return sequence;
}

export interface CreateUserOverrides {
  name?: string;
  email?: string;
  passwordHash?: string;
  role?: Role;
}

export interface CreateEventOverrides {
  code?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  startsAt?: Date;
  ticketPriceCents?: number;
  seatsAvailable?: number;
}

export interface CreateBookingInput {
  userId: string;
  eventId: string;
  tickets?: number;
  unitPriceCents?: number;
  totalPriceCents?: number;
  status?: BookingStatus;
  cancelledAt?: Date | null;
}

/** Inserts a User row for tests with normalized lowercase email. */
export async function createUser(
  prisma: PrismaClient,
  overrides: CreateUserOverrides = {},
): Promise<User> {
  const n = nextId();
  const email = (overrides.email ?? `user${n}@example.com`).trim().toLowerCase();

  return prisma.user.create({
    data: {
      name: overrides.name ?? `Test User ${n}`,
      email,
      passwordHash:
        overrides.passwordHash ?? '$2b$10$placeholderhashforintegrationtests000000000000000000',
      role: overrides.role ?? 'USER',
    },
  });
}

/** Inserts an ADMIN User row for tests. */
export async function createAdmin(
  prisma: PrismaClient,
  overrides: Omit<CreateUserOverrides, 'role'> = {},
): Promise<User> {
  return createUser(prisma, { ...overrides, role: 'ADMIN' });
}

/** Inserts an Event row for tests with uppercase trimmed code and future default startsAt. */
export async function createEvent(
  prisma: PrismaClient,
  overrides: CreateEventOverrides = {},
): Promise<Event> {
  const n = nextId();
  const code = (overrides.code ?? `EVT-${n}`).trim().toUpperCase();
  const defaultFutureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return prisma.event.create({
    data: {
      code,
      name: overrides.name ?? `Test Event ${n}`,
      venue: overrides.venue ?? `Test Venue ${n}`,
      category: overrides.category ?? 'CONCERT',
      startsAt: overrides.startsAt ?? defaultFutureDate,
      ticketPriceCents: overrides.ticketPriceCents ?? 5000,
      seatsAvailable: overrides.seatsAvailable ?? 100,
    },
  });
}

/** Inserts a Booking row for tests. */
export async function createBooking(
  prisma: PrismaClient,
  input: CreateBookingInput,
): Promise<Booking> {
  const tickets = input.tickets ?? 1;
  const unitPriceCents = input.unitPriceCents ?? 5000;
  const totalPriceCents = input.totalPriceCents ?? tickets * unitPriceCents;

  return prisma.booking.create({
    data: {
      userId: input.userId,
      eventId: input.eventId,
      tickets,
      unitPriceCents,
      totalPriceCents,
      status: input.status ?? 'CONFIRMED',
      cancelledAt: input.cancelledAt ?? null,
    },
  });
}
