import request from 'supertest';
import { createApp } from '../../src/app';

describe('Health endpoint and core app middleware', () => {
  const frontendUrl = 'http://localhost:5173';
  const app = createApp({ frontendUrl });

  it('GET /api/health returns 200 { status: "ok" }', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('sets helmet security headers', async () => {
    const res = await request(app).get('/api/health');

    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('allows CORS only for configured FRONTEND_URL', async () => {
    const allowedRes = await request(app).get('/api/health').set('Origin', frontendUrl);
    expect(allowedRes.headers['access-control-allow-origin']).toBe(frontendUrl);

    const disallowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');
    expect(disallowedRes.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('enforces the 100kb JSON body limit', async () => {
    const oversizedPayload = { data: 'a'.repeat(110 * 1024) };

    const res = await request(app).post('/api/health').send(oversizedPayload);

    expect(res.status).toBe(413);
  });
});
