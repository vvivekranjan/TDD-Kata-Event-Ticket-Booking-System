import { randomUUID } from 'crypto';
import request from 'supertest';
import { createApp } from '../../src/app';
import { TEST_JWT_EXPIRES_IN, TEST_JWT_SECRET, authHeader } from '../helpers/auth';
import { createTestPrismaClient, resetDatabase } from '../helpers/db';
import { createAdmin, createBooking, createEvent, createUser } from '../helpers/factories';

describe('Events endpoints (/api/events)', () => {
  const prisma = createTestPrismaClient();
  const app = createApp({
    frontendUrl: 'http://localhost:5173',
    prisma,
    jwtSecret: TEST_JWT_SECRET,
    jwtExpiresIn: TEST_JWT_EXPIRES_IN,
  });

  const futureDate = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('Auth and RBAC guards', () => {
    it('requires authentication on all event endpoints (401)', async () => {
      const id = randomUUID();
      expect((await request(app).get('/api/events')).status).toBe(401);
      expect((await request(app).get('/api/events/search')).status).toBe(401);
      expect((await request(app).post('/api/events').send({})).status).toBe(401);
      expect((await request(app).put(`/api/events/${id}`).send({})).status).toBe(401);
      expect((await request(app).delete(`/api/events/${id}`)).status).toBe(401);
      expect(
        (await request(app).post(`/api/events/${id}/add-seats`).send({ seats: 5 })).status,
      ).toBe(401);
    });

    it('forbids USER from calling ADMIN event endpoints (403)', async () => {
      const user = await createUser(prisma);
      const id = randomUUID();

      expect(
        (
          await request(app)
            .post('/api/events')
            .set(authHeader(user))
            .send({
              code: 'EVT-1',
              name: 'Test',
              venue: 'Arena',
              category: 'CONCERT',
              startsAt: futureDate(5),
              ticketPriceCents: 1000,
              seatsAvailable: 10,
            })
        ).status,
      ).toBe(403);

      expect(
        (
          await request(app)
            .put(`/api/events/${id}`)
            .set(authHeader(user))
            .send({ name: 'New Name' })
        ).status,
      ).toBe(403);

      expect((await request(app).delete(`/api/events/${id}`).set(authHeader(user))).status).toBe(
        403,
      );

      expect(
        (
          await request(app)
            .post(`/api/events/${id}/add-seats`)
            .set(authHeader(user))
            .send({ seats: 5 })
        ).status,
      ).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('creates an event as ADMIN with normalized code and returns 201', async () => {
      const admin = await createAdmin(prisma);
      const startsAt = futureDate(10);

      const res = await request(app).post('/api/events').set(authHeader(admin)).send({
        code: '  rock-01  ',
        name: 'Rock Concert',
        venue: 'Main Stadium',
        category: 'CONCERT',
        startsAt,
        ticketPriceCents: 4500,
        seatsAvailable: 250,
      });

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(String),
        code: 'ROCK-01',
        name: 'Rock Concert',
        venue: 'Main Stadium',
        category: 'CONCERT',
        ticketPriceCents: 4500,
        seatsAvailable: 250,
      });
    });

    it('rejects duplicate code case-insensitively with 409 EVENT_CODE_TAKEN', async () => {
      const admin = await createAdmin(prisma);
      await createEvent(prisma, { code: 'CONF-2026' });

      const res = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send({
          code: 'conf-2026',
          name: 'Another Conf',
          venue: 'Hall A',
          category: 'CONFERENCE',
          startsAt: futureDate(5),
          ticketPriceCents: 2000,
          seatsAvailable: 50,
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('rejects startsAt in the past, invalid category, and negative price (400)', async () => {
      const admin = await createAdmin(prisma);

      const pastRes = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send({
          code: 'PAST-1',
          name: 'Past Event',
          venue: 'Hall',
          category: 'THEATRE',
          startsAt: pastDate(1),
          ticketPriceCents: 1000,
          seatsAvailable: 10,
        });
      expect(pastRes.status).toBe(400);

      const badCatRes = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send({
          code: 'CAT-1',
          name: 'Bad Category',
          venue: 'Hall',
          category: 'COMEDY',
          startsAt: futureDate(2),
          ticketPriceCents: 1000,
          seatsAvailable: 10,
        });
      expect(badCatRes.status).toBe(400);

      const negPriceRes = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send({
          code: 'NEG-1',
          name: 'Neg Price',
          venue: 'Hall',
          category: 'SPORTS',
          startsAt: futureDate(2),
          ticketPriceCents: -100,
          seatsAvailable: 10,
        });
      expect(negPriceRes.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events sorted by startsAt ascending', async () => {
      const user = await createUser(prisma);
      await createEvent(prisma, { code: 'PAST', startsAt: new Date(pastDate(2)) });
      const later = await createEvent(prisma, {
        code: 'LATER',
        startsAt: new Date(futureDate(10)),
      });
      const sooner = await createEvent(prisma, {
        code: 'SOONER',
        startsAt: new Date(futureDate(3)),
      });

      const res = await request(app).get('/api/events').set(authHeader(user));

      expect(res.status).toBe(200);
      expect(res.body.map((e: { id: string }) => e.id)).toEqual([sooner.id, later.id]);
    });
  });

  describe('GET /api/events/search', () => {
    it('supports individual filters, combined filters, inclusive bounds, empty results, and rejects invalid ranges', async () => {
      const user = await createUser(prisma);
      const day5 = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
      const day10 = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);
      const day15 = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);

      await createEvent(prisma, {
        code: 'PAST-JAZZ',
        name: 'Jazz Night',
        venue: 'Blue Note',
        category: 'CONCERT',
        startsAt: new Date(pastDate(3)),
        ticketPriceCents: 1500,
      });

      const jazz = await createEvent(prisma, {
        code: 'JAZZ-1',
        name: 'Midnight Jazz Gala',
        venue: 'Blue Note Club',
        category: 'CONCERT',
        startsAt: day5,
        ticketPriceCents: 1500,
      });

      const tech = await createEvent(prisma, {
        code: 'TECH-1',
        name: 'TypeScript Conf',
        venue: 'Convention Center',
        category: 'CONFERENCE',
        startsAt: day10,
        ticketPriceCents: 5000,
      });

      const derby = await createEvent(prisma, {
        code: 'SPORT-1',
        name: 'City Derby',
        venue: 'National Stadium',
        category: 'SPORTS',
        startsAt: day15,
        ticketPriceCents: 3000,
      });

      // No filters -> all upcoming sorted
      const allRes = await request(app).get('/api/events/search').set(authHeader(user));
      expect(allRes.status).toBe(200);
      expect(allRes.body.map((e: { id: string }) => e.id)).toEqual([jazz.id, tech.id, derby.id]);

      // Name filter (case-insensitive contains)
      const byName = await request(app)
        .get('/api/events/search')
        .query({ name: 'jazz' })
        .set(authHeader(user));
      expect(byName.status).toBe(200);
      expect(byName.body.map((e: { id: string }) => e.id)).toEqual([jazz.id]);

      // Venue filter (case-insensitive contains)
      const byVenue = await request(app)
        .get('/api/events/search')
        .query({ venue: 'convention' })
        .set(authHeader(user));
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.map((e: { id: string }) => e.id)).toEqual([tech.id]);

      // Category filter
      const byCategory = await request(app)
        .get('/api/events/search')
        .query({ category: 'SPORTS' })
        .set(authHeader(user));
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.map((e: { id: string }) => e.id)).toEqual([derby.id]);

      // Inclusive date bounds
      const byDateBounds = await request(app)
        .get('/api/events/search')
        .query({ from: day5.toISOString(), to: day10.toISOString() })
        .set(authHeader(user));
      expect(byDateBounds.status).toBe(200);
      expect(byDateBounds.body.map((e: { id: string }) => e.id)).toEqual([jazz.id, tech.id]);

      // Inclusive price bounds
      const byPriceBounds = await request(app)
        .get('/api/events/search')
        .query({ minPrice: '1500', maxPrice: '3000' })
        .set(authHeader(user));
      expect(byPriceBounds.status).toBe(200);
      expect(byPriceBounds.body.map((e: { id: string }) => e.id)).toEqual([jazz.id, derby.id]);

      const byMinPriceOnly = await request(app)
        .get('/api/events/search')
        .query({ minPrice: '3000' })
        .set(authHeader(user));
      expect(byMinPriceOnly.status).toBe(200);
      expect(byMinPriceOnly.body.map((e: { id: string }) => e.id)).toEqual([tech.id, derby.id]);

      const byMaxPriceOnly = await request(app)
        .get('/api/events/search')
        .query({ maxPrice: '2000' })
        .set(authHeader(user));
      expect(byMaxPriceOnly.status).toBe(200);
      expect(byMaxPriceOnly.body.map((e: { id: string }) => e.id)).toEqual([jazz.id]);

      // Combined filters
      const combined = await request(app)
        .get('/api/events/search')
        .query({
          name: 'conf',
          venue: 'center',
          category: 'CONFERENCE',
          from: day5.toISOString(),
          to: day15.toISOString(),
          minPrice: '4000',
          maxPrice: '6000',
        })
        .set(authHeader(user));
      expect(combined.status).toBe(200);
      expect(combined.body.map((e: { id: string }) => e.id)).toEqual([tech.id]);

      // No match -> []
      const noMatch = await request(app)
        .get('/api/events/search')
        .query({ name: 'nonexistent-show' })
        .set(authHeader(user));
      expect(noMatch.status).toBe(200);
      expect(noMatch.body).toEqual([]);

      // Invalid ranges -> 400
      const badDateRange = await request(app)
        .get('/api/events/search')
        .query({ from: day15.toISOString(), to: day5.toISOString() })
        .set(authHeader(user));
      expect(badDateRange.status).toBe(400);

      const badPriceRange = await request(app)
        .get('/api/events/search')
        .query({ minPrice: '5000', maxPrice: '1000' })
        .set(authHeader(user));
      expect(badPriceRange.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('partially updates an event and allows keeping its own code', async () => {
      const admin = await createAdmin(prisma);
      const event = await createEvent(prisma, {
        code: 'OWN-1',
        name: 'Old Name',
        ticketPriceCents: 1000,
      });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set(authHeader(admin))
        .send({ code: 'own-1', name: 'Updated Name', ticketPriceCents: 2000 });

      expect(res.status).toBe(200);
      expect(res.body.code).toBe('OWN-1');
      expect(res.body.name).toBe('Updated Name');
      expect(res.body.ticketPriceCents).toBe(2000);
    });

    it('rejects changing code to another event code with 409 EVENT_CODE_TAKEN', async () => {
      const admin = await createAdmin(prisma);
      await createEvent(prisma, { code: 'TAKEN-CODE' });
      const target = await createEvent(prisma, { code: 'OTHER-CODE' });

      const res = await request(app)
        .put(`/api/events/${target.id}`)
        .set(authHeader(admin))
        .send({ code: 'taken-code' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    });

    it('rejects seatsAvailable updates and leaves DB seats unchanged', async () => {
      const admin = await createAdmin(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 42 });

      const res = await request(app)
        .put(`/api/events/${event.id}`)
        .set(authHeader(admin))
        .send({ name: 'Sneaky Edit', seatsAvailable: 999 });

      expect(res.status).toBe(400);
      const refreshed = await prisma.event.findUnique({ where: { id: event.id } });
      expect(refreshed?.seatsAvailable).toBe(42);
    });

    it('returns 404 for unknown event id', async () => {
      const admin = await createAdmin(prisma);

      const res = await request(app)
        .put(`/api/events/${randomUUID()}`)
        .set(authHeader(admin))
        .send({ name: 'Missing' });
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');

      const nonUuidRes = await request(app)
        .put('/api/events/not-a-uuid')
        .set(authHeader(admin))
        .send({ name: 'Missing' });
      expect(nonUuidRes.status).toBe(404);
      expect(nonUuidRes.body.error.code).toBe('EVENT_NOT_FOUND');
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('deletes an event (204) and cascades to remove its bookings', async () => {
      const admin = await createAdmin(prisma);
      const user = await createUser(prisma);
      const event = await createEvent(prisma);
      const booking = await createBooking(prisma, { userId: user.id, eventId: event.id });

      const res = await request(app).delete(`/api/events/${event.id}`).set(authHeader(admin));

      expect(res.status).toBe(204);
      expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
      expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toBeNull();
    });

    it('returns 404 when deleting an unknown event', async () => {
      const admin = await createAdmin(prisma);

      const res = await request(app).delete(`/api/events/${randomUUID()}`).set(authHeader(admin));
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('atomically increments seatsAvailable and returns 200', async () => {
      const admin = await createAdmin(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 10 });

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(authHeader(admin))
        .send({ seats: 25 });

      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(35);
    });

    it('rejects 0, negative, decimal, string, and missing seats with 400', async () => {
      const admin = await createAdmin(prisma);
      const event = await createEvent(prisma, { seatsAvailable: 10 });

      for (const payload of [{ seats: 0 }, { seats: -5 }, { seats: 1.5 }, { seats: '5' }, {}]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set(authHeader(admin))
          .send(payload);
        expect(res.status).toBe(400);
      }
    });

    it('returns 404 for unknown event id', async () => {
      const admin = await createAdmin(prisma);

      const res = await request(app)
        .post(`/api/events/${randomUUID()}/add-seats`)
        .set(authHeader(admin))
        .send({ seats: 5 });

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('EVENT_NOT_FOUND');
    });
  });
});
