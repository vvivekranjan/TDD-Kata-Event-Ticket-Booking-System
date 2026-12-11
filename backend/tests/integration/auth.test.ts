import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../src/app';
import { TEST_JWT_EXPIRES_IN, TEST_JWT_SECRET } from '../helpers/auth';
import { createTestPrismaClient, resetDatabase } from '../helpers/db';

describe('Auth endpoints (/api/auth)', () => {
  const prisma = createTestPrismaClient();
  const app = createApp({
    frontendUrl: 'http://localhost:5173',
    prisma,
    jwtSecret: TEST_JWT_SECRET,
    jwtExpiresIn: TEST_JWT_EXPIRES_IN,
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a USER, returns 201 { token, user }, normalizes email, and omits passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Smith',
        email: 'Alice@Example.COM',
        password: 'password123',
      });

      expect(res.status).toBe(201);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: 'Alice Smith',
        email: 'alice@example.com',
        role: 'USER',
        createdAt: expect.any(String),
      });
      expect(res.body.user.passwordHash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, TEST_JWT_SECRET) as { sub: string; role: string };
      expect(decoded.sub).toBe(res.body.user.id);
      expect(decoded.role).toBe('USER');
    });

    it('ignores any role field in the request body and always creates a USER', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'password123',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');

      const dbUser = await prisma.user.findUnique({ where: { id: res.body.user.id } });
      expect(dbUser?.role).toBe('USER');
    });

    it('rejects duplicate email case-insensitively with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Clone',
        email: 'ALICE@example.com',
        password: 'password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects invalid payloads with 400 and structured details', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'invalid-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Jones',
        email: 'bob@example.com',
        password: 'password123',
      });
    });

    it('authenticates valid credentials and returns 200 { token, user } without passwordHash', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'BOB@Example.COM',
        password: 'password123',
      });

      expect(res.status).toBe(200);
      expect(typeof res.body.token).toBe('string');
      expect(res.body.user).toEqual({
        id: expect.any(String),
        name: 'Bob Jones',
        email: 'bob@example.com',
        role: 'USER',
        createdAt: expect.any(String),
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('returns 401 with the same generic error message for wrong password and unknown email', async () => {
      const wrongPasswordRes = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'wrong-password',
      });

      const unknownEmailRes = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'password123',
      });

      expect(wrongPasswordRes.status).toBe(401);
      expect(unknownEmailRes.status).toBe(401);
      expect(wrongPasswordRes.body.error).toEqual(unknownEmailRes.body.error);
    });
  });
});
