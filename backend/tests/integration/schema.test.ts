import { createTestPrismaClient, resetDatabase } from '../helpers/db';
import { createAdmin, createBooking, createEvent, createUser } from '../helpers/factories';

describe('Prisma schema constraints and test factories', () => {
  const prisma = createTestPrismaClient();

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates normalized users, admins, events, and bookings via factories', async () => {
    const user = await createUser(prisma, { email: '  Alice@Example.COM  ' });
    const admin = await createAdmin(prisma, { email: 'Admin@Example.COM' });
    const event = await createEvent(prisma, { code: '  rock-01  ', seatsAvailable: 20 });
    const booking = await createBooking(prisma, {
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      unitPriceCents: 2500,
    });

    expect(user.email).toBe('alice@example.com');
    expect(user.role).toBe('USER');
    expect(admin.role).toBe('ADMIN');
    expect(event.code).toBe('ROCK-01');
    expect(booking.totalPriceCents).toBe(5000);
    expect(booking.status).toBe('CONFIRMED');
  });

  it('enforces DB CHECK constraint seatsAvailable >= 0', async () => {
    const event = await createEvent(prisma, { seatsAvailable: 1 });

    await expect(
      prisma.event.update({
        where: { id: event.id },
        data: { seatsAvailable: -1 },
      }),
    ).rejects.toThrow(/Event_seatsAvailable_check|check constraint/i);
  });

  it('cascades booking deletions when an event is deleted', async () => {
    const user = await createUser(prisma);
    const event = await createEvent(prisma);
    await createBooking(prisma, { userId: user.id, eventId: event.id });

    await prisma.event.delete({ where: { id: event.id } });

    const remainingBookings = await prisma.booking.findMany({ where: { eventId: event.id } });
    expect(remainingBookings).toHaveLength(0);
  });
});
