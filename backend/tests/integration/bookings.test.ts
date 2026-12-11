import { randomUUID } from 'crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { TEST_JWT_EXPIRES_IN, TEST_JWT_SECRET, authHeader } from '../helpers/auth';
import { createTestPrismaClient, resetDatabase } from '../helpers/db';
import { createAdmin, createBooking, createEvent, createUser } from '../helpers/factories';

describe('Bookings endpoints (/api/events/:id/book, /api/bookings)', () => {
  const prisma = createTestPrismaClient();
  const app = createApp({
    frontendUrl: 'http://localhost:5173',
    prisma,
    jwtSecret: TEST_JWT_SECRET,
    jwtExpiresIn: TEST_JWT_EXPIRES_IN,
  });

  const pastDate = (daysAgo: number) => new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Auth guards', () => {
    it('requires authentication on all booking endpoints (401)', async () => {
      const id = randomUUID();
      expect((await request(app).post(`/api/events/${id}/book`).send({ tickets: 1 })).status).toBe(
        401,
      );
      expect((await request(app).get('/api/bookings/me')).status).toBe(401);
      expect((await request(app).post(`/api/bookings/${id}/cancel`)).status).toBe(401);
    });
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decrements seatsAvailable, returns event summary, and snapshots price', async () => {
      const user = await createUser(prisma);
      const admin = await createAdmin(prisma);
      const event = await createEvent(prisma, {
        code: 'SHOW-1',
        name: 'Symphony Night',
        venue: 'Grand Hall',
        ticketPriceCents: 2500,
        seatsAvailable: 10,
      });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(user))
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(String),
        userId: user.id,
        eventId: event.id,
        tickets: 3,
        unitPriceCents: 2500,
        totalPriceCents: 7500,
        status: 'CONFIRMED',
        cancelledAt: null,
        event: {
          id: event.id,
          name: 'Symphony Night',
          code: 'SHOW-1',
          venue: 'Grand Hall',
        },
      });

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Update event price later; existing booking must retain original snapshot
      await request(app)
        .put(`/api/events/${event.id}`)
        .set(authHeader(admin))
        .send({ ticketPriceCents: 9999 });

      const storedBooking = await prisma.booking.findUnique({ where: { id: res.body.id } });
      expect(storedBooking?.unitPriceCents).toBe(2500);
      expect(storedBooking?.totalPriceCents).toBe(7500);
    });

    it('allows an ADMIN to book tickets as well', async () => {
      const admin = await createAdmin(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 5, ticketPriceCents: 1000 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(admin))
        .send({ tickets: 2 });

      expect(res.status).toBe(201);
      expect(res.body.totalPriceCents).toBe(2000);
    });

    it('rejects invalid tickets (0, -1, 1.5, "2", missing) with 400 and leaves seats unchanged', async () => {
      const user = await createUser(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 10 });

      for (const payload of [
        { tickets: 0 },
        { tickets: -1 },
        { tickets: 1.5 },
        { tickets: '2' },
        {},
      ]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set(authHeader(user))
          .send(payload);
        expect(res.status).toBe(400);
      }

      const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.seatsAvailable).toBe(10);
    });

    it('rejects tickets > seatsAvailable with 409 INSUFFICIENT_SEATS and leaves seats unchanged', async () => {
      const user = await createUser(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(user))
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');

      const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.seatsAvailable).toBe(4);
    });

    it('allows booking all remaining seats to 0 and rejects the next booking with 409', async () => {
      const user = await createUser(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 3 });

      const okRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(user))
        .send({ tickets: 3 });
      expect(okRes.status).toBe(201);

      const afterFirst = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterFirst?.seatsAvailable).toBe(0);

      const soldOutRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(user))
        .send({ tickets: 1 });
      expect(soldOutRes.status).toBe(409);
      expect(soldOutRes.body.error.code).toBe('INSUFFICIENT_SEATS');
    });

    it('rejects booking for an already started event with 409 EVENT_STARTED', async () => {
      const user = await createUser(prisma);
      const pastEvent = await createEvent(prisma, {
        startsAt: pastDate(1),
        seatsAvailable: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set(authHeader(user))
        .send({ tickets: 2 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');

      const refreshed = await prisma.event.findUnique({ where: { id: pastEvent.id } });
      expect(refreshed?.seatsAvailable).toBe(20);
    });

    it('returns 404 EVENT_NOT_FOUND for unknown event id', async () => {
      const user = await createUser(prisma);

      const res = await request(app)
        .post(`/api/events/${randomUUID()}/book`)
        .set(authHeader(user))
        .send({ tickets: 1 });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');

      const nonUuidRes = await request(app)
        .post('/api/events/not-a-uuid/book')
        .set(authHeader(user))
        .send({ tickets: 1 });
      expect(nonUuidRes.status).toBe(404);
      expect(nonUuidRes.body.error.code).toBe('EVENT_NOT_FOUND');
    });

    it('prevents overbooking under parallel concurrent requests', async () => {
      const users = await Promise.all(Array.from({ length: 8 }, () => createUser(prisma)));
      const event = await createEvent(prisma, { seatsAvailable: 5, ticketPriceCents: 1000 });

      const responses = await Promise.all(
        users.map((u) =>
          request(app).post(`/api/events/${event.id}/book`).set(authHeader(u)).send({ tickets: 2 }),
        ),
      );

      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(2);
      expect(conflicts).toHaveLength(6);
      conflicts.forEach((r) => {
        expect(r.body.error.code).toBe('INSUFFICIENT_SEATS');
      });

      const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.seatsAvailable).toBe(1);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the caller bookings ordered newest first with event summary', async () => {
      const alice = await createUser(prisma);
      const bob = await createUser(prisma);
      const event1 = await createEvent(prisma, { code: 'EVT-1', name: 'First Show' });
      const event2 = await createEvent(prisma, { code: 'EVT-2', name: 'Second Show' });

      const older = await createBooking(prisma, { userId: alice.id, eventId: event1.id });
      await new Promise((resolve) => setTimeout(resolve, 15));
      const newer = await createBooking(prisma, { userId: alice.id, eventId: event2.id });
      await createBooking(prisma, { userId: bob.id, eventId: event1.id });

      const res = await request(app).get('/api/bookings/me').set(authHeader(alice));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body.map((b: { id: string }) => b.id)).toEqual([newer.id, older.id]);
      expect(res.body[0].event).toEqual({
        id: event2.id,
        name: 'Second Show',
        code: 'EVT-2',
        venue: event2.venue,
        startsAt: event2.startsAt.toISOString(),
      });
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels owner booking, sets cancelledAt, and restores seats once', async () => {
      const owner = await createUser(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(owner))
        .send({ tickets: 4 });
      const bookingId = bookRes.body.id as string;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set(authHeader(owner));

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.status).toBe('CANCELLED');
      expect(cancelRes.body.cancelledAt).toEqual(expect.any(String));

      const refreshedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshedEvent?.seatsAvailable).toBe(10);

      // Second cancel -> 409 and seats NOT incremented again
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set(authHeader(owner));

      expect(secondCancel.status).toBe(409);
      expect(secondCancel.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');

      const afterSecondCancel = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterSecondCancel?.seatsAvailable).toBe(10);
    });

    it('restores seats only once even under concurrent double cancel', async () => {
      const owner = await createUser(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 5 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(owner))
        .send({ tickets: 3 });
      const bookingId = bookRes.body.id as string;

      const [r1, r2] = await Promise.all([
        request(app).post(`/api/bookings/${bookingId}/cancel`).set(authHeader(owner)),
        request(app).post(`/api/bookings/${bookingId}/cancel`).set(authHeader(owner)),
      ]);

      const statuses = [r1.status, r2.status].sort();
      expect(statuses).toEqual([200, 409]);

      const refreshedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshedEvent?.seatsAvailable).toBe(5);
    });

    it('forbids another user from cancelling someone else booking (403)', async () => {
      const owner = await createUser(prisma);
      const other = await createUser(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 10 });
      const booking = await createBooking(prisma, {
        userId: owner.id,
        eventId: event.id,
        tickets: 2,
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set(authHeader(other));

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    });

    it('rejects cancelling a booking once the event has started (409 EVENT_STARTED)', async () => {
      const owner = await createUser(prisma);
      const startedEvent = await createEvent(prisma, {
        startsAt: pastDate(1),
        seatsAvailable: 10,
      });
      const booking = await createBooking(prisma, {
        userId: owner.id,
        eventId: startedEvent.id,
        tickets: 2,
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set(authHeader(owner));

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_STARTED');

      const refreshedEvent = await prisma.event.findUnique({ where: { id: startedEvent.id } });
      expect(refreshedEvent?.seatsAvailable).toBe(10);
    });

    it('returns 404 BOOKING_NOT_FOUND for unknown booking id', async () => {
      const user = await createUser(prisma);

      const res = await request(app)
        .post(`/api/bookings/${randomUUID()}/cancel`)
        .set(authHeader(user));
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('BOOKING_NOT_FOUND');

      const nonUuidRes = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set(authHeader(user));
      expect(nonUuidRes.status).toBe(404);
      expect(nonUuidRes.body.error.code).toBe('BOOKING_NOT_FOUND');
    });
  });
});
