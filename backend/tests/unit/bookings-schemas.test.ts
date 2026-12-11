import {
  bookEventSchema,
  calculateTotalPriceCents,
} from '../../src/modules/bookings/bookings.schemas';

describe('booking schema and price calculation', () => {
  describe('bookEventSchema', () => {
    it('accepts positive integers >= 1', () => {
      expect(bookEventSchema.parse({ tickets: 1 })).toEqual({ tickets: 1 });
      expect(bookEventSchema.parse({ tickets: 5 })).toEqual({ tickets: 5 });
    });

    it('rejects 0, negatives, decimals, strings, and missing tickets', () => {
      expect(() => bookEventSchema.parse({ tickets: 0 })).toThrow();
      expect(() => bookEventSchema.parse({ tickets: -3 })).toThrow();
      expect(() => bookEventSchema.parse({ tickets: 1.5 })).toThrow();
      expect(() => bookEventSchema.parse({ tickets: '2' })).toThrow();
      expect(() => bookEventSchema.parse({})).toThrow();
    });
  });

  describe('calculateTotalPriceCents', () => {
    it('multiplies integer unitPriceCents by integer tickets exactly', () => {
      expect(calculateTotalPriceCents(2599, 3)).toBe(7797);
      expect(calculateTotalPriceCents(0, 4)).toBe(0);
    });
  });
});
