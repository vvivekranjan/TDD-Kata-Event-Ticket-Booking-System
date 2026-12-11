import { parseEnv } from '../../src/config/env';

describe('parseEnv', () => {
  const validEnv = {
    DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/ticket_booking_test',
    JWT_SECRET: 'a-very-secure-secret-with-at-least-32-characters',
    FRONTEND_URL: 'http://localhost:5173',
  };

  it('parses valid environment variables and applies defaults', () => {
    const parsed = parseEnv(validEnv);

    expect(parsed).toEqual({
      NODE_ENV: 'development',
      PORT: 4000,
      DATABASE_URL: validEnv.DATABASE_URL,
      JWT_SECRET: validEnv.JWT_SECRET,
      JWT_EXPIRES_IN: '7d',
      FRONTEND_URL: validEnv.FRONTEND_URL,
      ADMIN_EMAIL: undefined,
      ADMIN_PASSWORD: undefined,
    });
  });

  it('coerces PORT and accepts optional admin credentials and postgres:// scheme', () => {
    const parsed = parseEnv({
      ...validEnv,
      DATABASE_URL: 'postgres://postgres:postgres@localhost:5432/ticket_booking_test',
      NODE_ENV: 'production',
      PORT: '8080',
      JWT_EXPIRES_IN: '1d',
      ADMIN_EMAIL: 'admin@example.com',
      ADMIN_PASSWORD: 'StrongPassword123',
    });

    expect(parsed.NODE_ENV).toBe('production');
    expect(parsed.PORT).toBe(8080);
    expect(parsed.JWT_EXPIRES_IN).toBe('1d');
    expect(parsed.ADMIN_EMAIL).toBe('admin@example.com');
    expect(parsed.ADMIN_PASSWORD).toBe('StrongPassword123');
  });

  it('throws when DATABASE_URL is missing or invalid', () => {
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: undefined })).toThrow();
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: 'not-a-url' })).toThrow();
    expect(() => parseEnv({ ...validEnv, DATABASE_URL: 'http://localhost:5432/db' })).toThrow();
  });

  it('throws when JWT_SECRET is missing or too short', () => {
    expect(() => parseEnv({ ...validEnv, JWT_SECRET: undefined })).toThrow();
    expect(() => parseEnv({ ...validEnv, JWT_SECRET: 'too-short' })).toThrow();
  });

  it('throws when FRONTEND_URL is missing or invalid', () => {
    expect(() => parseEnv({ ...validEnv, FRONTEND_URL: undefined })).toThrow();
    expect(() => parseEnv({ ...validEnv, FRONTEND_URL: 'not-a-url' })).toThrow();
  });

  it('throws when PORT is out of range or non-numeric', () => {
    expect(() => parseEnv({ ...validEnv, PORT: 'abc' })).toThrow();
    expect(() => parseEnv({ ...validEnv, PORT: '0' })).toThrow();
    expect(() => parseEnv({ ...validEnv, PORT: '70000' })).toThrow();
  });
});
