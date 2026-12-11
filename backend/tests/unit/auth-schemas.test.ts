import { loginSchema, registerSchema } from '../../src/modules/auth/auth.schemas';

describe('auth schemas', () => {
  describe('registerSchema', () => {
    it('accepts valid payload, trims strings, lowercases email, and strips role', () => {
      const parsed = registerSchema.parse({
        name: '  Jane Doe  ',
        email: '  JANE@Example.COM ',
        password: 'password123',
        role: 'ADMIN',
      });

      expect(parsed).toEqual({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'password123',
      });
      expect('role' in parsed).toBe(false);
    });

    it('rejects empty name, invalid email, and short password', () => {
      expect(() =>
        registerSchema.parse({ name: '   ', email: 'jane@example.com', password: 'password123' }),
      ).toThrow();
      expect(() =>
        registerSchema.parse({ name: 'Jane', email: 'not-an-email', password: 'password123' }),
      ).toThrow();
      expect(() =>
        registerSchema.parse({ name: 'Jane', email: 'jane@example.com', password: 'short' }),
      ).toThrow();
    });
  });

  describe('loginSchema', () => {
    it('accepts valid login credentials and normalizes email', () => {
      const parsed = loginSchema.parse({
        email: '  USER@Example.COM ',
        password: 'any-non-empty-password',
      });

      expect(parsed).toEqual({
        email: 'user@example.com',
        password: 'any-non-empty-password',
      });
    });

    it('rejects invalid email or empty password', () => {
      expect(() => loginSchema.parse({ email: 'bad-email', password: 'secret' })).toThrow();
      expect(() => loginSchema.parse({ email: 'user@example.com', password: '' })).toThrow();
    });
  });
});
