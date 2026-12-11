import express, { Request } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { authenticate, getAuthenticatedUserId } from '../../src/middleware/authenticate';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requireRole } from '../../src/middleware/requireRole';
import { TEST_JWT_SECRET, signAuthToken } from '../helpers/auth';

describe('authenticate and requireRole middleware', () => {
  function buildProtectedApp() {
    const app = express();
    app.use(express.json());
    const auth = authenticate(TEST_JWT_SECRET);

    app.get('/protected', auth, (req, res) => {
      res.status(200).json({ user: req.user });
    });

    app.get('/admin-only', auth, requireRole('ADMIN'), (req, res) => {
      res.status(200).json({ ok: true, user: req.user });
    });

    app.get('/unauthenticated-role-check', requireRole('ADMIN'), (_req, res) => {
      res.status(200).json({ ok: true });
    });

    app.use(errorHandler);
    return app;
  }

  const app = buildProtectedApp();

  it('rejects requests with no Authorization header (401)', async () => {
    const res = await request(app).get('/protected');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects requests with non-Bearer or malformed tokens (401)', async () => {
    const basicRes = await request(app).get('/protected').set('Authorization', 'Basic abc');
    expect(basicRes.status).toBe(401);

    const emptyBearer = await request(app).get('/protected').set('Authorization', 'Bearer ');
    expect(emptyBearer.status).toBe(401);

    const malformed = await request(app).get('/protected').set('Authorization', 'Bearer not.a.jwt');
    expect(malformed.status).toBe(401);

    const wrongSecret = jwt.sign({ sub: 'user-1', role: 'USER' }, 'wrong-secret-at-least-32-chars');
    const badSig = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${wrongSecret}`);
    expect(badSig.status).toBe(401);
  });

  it('rejects expired tokens (401)', async () => {
    const expired = signAuthToken(
      { id: '00000000-0000-0000-0000-000000000001', role: 'USER' },
      { expiresIn: -10 },
    );

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
  });

  it('rejects tokens with invalid payload structure (401)', async () => {
    const invalidPayload = jwt.sign({ foo: 'bar' }, TEST_JWT_SECRET);

    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${invalidPayload}`);

    expect(res.status).toBe(401);
  });

  it('allows valid token and attaches req.user', async () => {
    const token = signAuthToken({ id: '00000000-0000-0000-0000-000000000001', role: 'USER' });

    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: '00000000-0000-0000-0000-000000000001',
      role: 'USER',
    });
  });

  it('returns 403 when a USER hits an ADMIN-only route', async () => {
    const token = signAuthToken({ id: '00000000-0000-0000-0000-000000000001', role: 'USER' });

    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an ADMIN to hit an ADMIN-only route', async () => {
    const token = signAuthToken({ id: '00000000-0000-0000-0000-000000000002', role: 'ADMIN' });

    const res = await request(app).get('/admin-only').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('returns 401 if requireRole runs without req.user', async () => {
    const res = await request(app).get('/unauthenticated-role-check');

    expect(res.status).toBe(401);
  });

  it('throws UnauthorizedError when getAuthenticatedUserId is called without req.user', () => {
    expect(() => getAuthenticatedUserId({} as Request)).toThrow(/authentication required/i);
  });
});
