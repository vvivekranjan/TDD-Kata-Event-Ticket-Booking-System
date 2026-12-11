import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../../src/modules/events/events.schemas';

describe('event schemas', () => {
  const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  describe('createEventSchema', () => {
    it('accepts valid event payload and normalizes code to trimmed uppercase', () => {
      const parsed = createEventSchema.parse({
        code: '  rock-2026  ',
        name: '  Rock Night  ',
        venue: '  City Arena  ',
        category: 'CONCERT',
        startsAt: futureIso,
        ticketPriceCents: 4999,
        seatsAvailable: 100,
      });

      expect(parsed.code).toBe('ROCK-2026');
      expect(parsed.name).toBe('Rock Night');
      expect(parsed.venue).toBe('City Arena');
      expect(parsed.startsAt).toBeInstanceOf(Date);
      expect(parsed.ticketPriceCents).toBe(4999);
      expect(parsed.seatsAvailable).toBe(100);
    });

    it('rejects past startsAt, invalid category, negative price, and non-integer seats', () => {
      const base = {
        code: 'EVT-1',
        name: 'Event',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: futureIso,
        ticketPriceCents: 1000,
        seatsAvailable: 10,
      };

      expect(() => createEventSchema.parse({ ...base, startsAt: pastIso })).toThrow();
      expect(() => createEventSchema.parse({ ...base, category: 'FESTIVAL' })).toThrow();
      expect(() => createEventSchema.parse({ ...base, ticketPriceCents: -1 })).toThrow();
      expect(() => createEventSchema.parse({ ...base, ticketPriceCents: 12.5 })).toThrow();
      expect(() => createEventSchema.parse({ ...base, seatsAvailable: -5 })).toThrow();
      expect(() => createEventSchema.parse({ ...base, seatsAvailable: 2.5 })).toThrow();
    });
  });

  describe('updateEventSchema', () => {
    it('accepts partial updates with at least one allowed field', () => {
      const parsed = updateEventSchema.parse({
        code: '  updated-1 ',
        ticketPriceCents: 2500,
      });

      expect(parsed).toEqual({
        code: 'UPDATED-1',
        ticketPriceCents: 2500,
      });
    });

    it('rejects empty body, past startsAt, and seatsAvailable field', () => {
      expect(() => updateEventSchema.parse({})).toThrow();
      expect(() => updateEventSchema.parse({ startsAt: pastIso })).toThrow();
      expect(() => updateEventSchema.parse({ seatsAvailable: 50 })).toThrow();
    });
  });

  describe('addSeatsSchema', () => {
    it('accepts positive integer seats and rejects 0, negatives, decimals, and strings', () => {
      expect(addSeatsSchema.parse({ seats: 15 })).toEqual({ seats: 15 });
      expect(() => addSeatsSchema.parse({ seats: 0 })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: -2 })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: 1.5 })).toThrow();
      expect(() => addSeatsSchema.parse({ seats: '5' })).toThrow();
    });
  });

  describe('searchEventsQuerySchema', () => {
    it('parses filters, treats empty strings as undefined, and handles date-only bounds', () => {
      const parsed = searchEventsQuerySchema.parse({
        name: '  jazz ',
        venue: '',
        category: 'CONCERT',
        from: '2026-12-20',
        to: '2026-12-22',
        minPrice: '500',
        maxPrice: '2500',
      });

      expect(parsed.name).toBe('jazz');
      expect(parsed.venue).toBeUndefined();
      expect(parsed.category).toBe('CONCERT');
      expect(parsed.from?.toISOString()).toBe('2026-12-20T00:00:00.000Z');
      expect(parsed.to?.toISOString()).toBe('2026-12-22T23:59:59.999Z');
      expect(parsed.minPrice).toBe(500);
      expect(parsed.maxPrice).toBe(2500);
    });

    it('rejects from > to, minPrice > maxPrice, negative prices, and invalid dates', () => {
      expect(() =>
        searchEventsQuerySchema.parse({
          from: '2026-12-25T00:00:00.000Z',
          to: '2026-12-20T00:00:00.000Z',
        }),
      ).toThrow();

      expect(() =>
        searchEventsQuerySchema.parse({
          minPrice: '3000',
          maxPrice: '1000',
        }),
      ).toThrow();

      expect(() => searchEventsQuerySchema.parse({ minPrice: '-10' })).toThrow();
      expect(() => searchEventsQuerySchema.parse({ from: 'not-a-date' })).toThrow();
    });
  });
});
