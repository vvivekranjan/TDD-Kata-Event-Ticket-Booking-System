import express from 'express';
import request from 'supertest';
import { z } from 'zod';
import { errorHandler } from '../../src/middleware/errorHandler';
import { notFound } from '../../src/middleware/notFound';
import { validate } from '../../src/middleware/validate';
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../src/shared/errors/AppError';

describe('AppError classes', () => {
  it('constructs typed error subclasses with expected status codes and defaults', () => {
    const val = new ValidationError('Bad input', [{ path: 'email', message: 'Invalid' }]);
    const unauth = new UnauthorizedError('Bad token');
    const forbidden = new ForbiddenError();
    const notFoundErr = new NotFoundError('Missing event', 'EVENT_NOT_FOUND');
    const conflict = new ConflictError('Duplicate', 'EMAIL_TAKEN');

    expect(val).toBeInstanceOf(AppError);
    expect(val.statusCode).toBe(400);
    expect(val.code).toBe('VALIDATION_ERROR');
    expect(val.details).toEqual([{ path: 'email', message: 'Invalid' }]);

    expect(unauth.statusCode).toBe(401);
    expect(unauth.code).toBe('UNAUTHORIZED');

    expect(forbidden.statusCode).toBe(403);
    expect(forbidden.code).toBe('FORBIDDEN');

    expect(notFoundErr.statusCode).toBe(404);
    expect(notFoundErr.code).toBe('EVENT_NOT_FOUND');

    expect(conflict.statusCode).toBe(409);
    expect(conflict.code).toBe('EMAIL_TAKEN');

    expect(new ValidationError().message).toBe('Invalid request data');
    expect(new UnauthorizedError().message).toBe('Authentication required');
    expect(new NotFoundError().message).toBe('Resource not found');
    expect(new ConflictError().message).toBe('Resource conflict');
  });
});

describe('errorHandler, notFound, and validate middleware', () => {
  function buildTestApp() {
    const app = express();
    app.use(express.json({ limit: '1kb' }));

    app.post(
      '/validated',
      validate(z.object({ name: z.string().trim().min(1), count: z.number().int().min(1) })),
      (req, res) => {
        res.status(200).json(req.body);
      },
    );

    app.get('/conflict', () => {
      throw new ConflictError('Already exists', 'RESOURCE_CONFLICT');
    });

    app.get('/unexpected', () => {
      throw new Error('Sensitive database connection detail');
    });

    app.use(notFound);
    app.use(errorHandler);
    return app;
  }

  const app = buildTestApp();

  it('formats AppError responses cleanly without leaking details when omitted', async () => {
    const res = await request(app).get('/conflict');

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: {
        code: 'RESOURCE_CONFLICT',
        message: 'Already exists',
      },
    });
  });

  it('validates body via Zod and strips unknown fields on success', async () => {
    const res = await request(app)
      .post('/validated')
      .send({ name: '  Alice  ', count: 2, extra: 'ignored' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ name: 'Alice', count: 2 });
  });

  it('returns 400 with structured details when Zod validation fails', async () => {
    const res = await request(app).post('/validated').send({ name: '', count: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toEqual(expect.any(String));
    expect(Array.isArray(res.body.error.details)).toBe(true);
    expect(res.body.error.details.length).toBeGreaterThanOrEqual(2);
  });

  it('maps malformed JSON to 400 INVALID_JSON', async () => {
    const res = await request(app)
      .post('/validated')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('maps oversized JSON body to 413 PAYLOAD_TOO_LARGE', async () => {
    const res = await request(app)
      .post('/validated')
      .send({ name: 'a'.repeat(2048), count: 1 });

    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('returns 404 JSON for unknown routes via notFound middleware', async () => {
    const res = await request(app).get('/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: expect.any(String),
      },
    });
  });

  it('maps unexpected errors to generic 500 without leaking stack or internal message', async () => {
    const res = await request(app).get('/unexpected');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
      },
    });
    expect(JSON.stringify(res.body)).not.toContain('Sensitive database');
  });
});
