import { Role } from '@prisma/client';
import jwt, { SignOptions } from 'jsonwebtoken';

export const TEST_JWT_SECRET = 'test-jwt-secret-that-is-at-least-32-characters-long';
export const TEST_JWT_EXPIRES_IN = '1h';

/** Signs a JWT for integration tests matching the production { sub, role } payload. */
export function signAuthToken(
  user: { id: string; role: Role },
  options: { secret?: string; expiresIn?: SignOptions['expiresIn'] } = {},
): string {
  return jwt.sign({ sub: user.id, role: user.role }, options.secret ?? TEST_JWT_SECRET, {
    expiresIn: options.expiresIn ?? TEST_JWT_EXPIRES_IN,
  });
}

/** Builds an Authorization Bearer header object for Supertest requests. */
export function authHeader(user: { id: string; role: Role }): { Authorization: string } {
  return { Authorization: `Bearer ${signAuthToken(user)}` };
}
