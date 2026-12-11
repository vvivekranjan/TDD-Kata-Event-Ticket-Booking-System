import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { API_BASE_URL, AUTH_STORAGE_KEY } from '../lib/constants';
import { server } from '../test/mswServer';
import { ApiError, apiRequest, setUnauthorizedHandler } from './client';

describe('apiRequest client', () => {
  it('adds Authorization Bearer header from stored auth', async () => {
    let seenAuthHeader: string | null = null;
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ token: 'secret-jwt', user: { id: 'u1' } }),
    );

    server.use(
      http.get(`${API_BASE_URL}/api/events`, ({ request }) => {
        seenAuthHeader = request.headers.get('authorization');
        return HttpResponse.json([]);
      }),
    );

    await apiRequest('/api/events');
    expect(seenAuthHeader).toBe('Bearer secret-jwt');
  });

  it('invokes unauthorized handler on 401 when auth is enabled, and skips it when skipAuth is true', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    server.use(
      http.get(`${API_BASE_URL}/api/events`, () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHORIZED', message: 'Expired token' } },
          { status: 401 },
        ),
      ),
      http.post(`${API_BASE_URL}/api/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
          { status: 401 },
        ),
      ),
    );

    await expect(
      apiRequest('/api/auth/login', {
        method: 'POST',
        body: { email: 'a@b.com', password: 'bad' },
        skipAuth: true,
      }),
    ).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).not.toHaveBeenCalled();

    await expect(apiRequest('/api/events')).rejects.toBeInstanceOf(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    setUnauthorizedHandler(null);
  });
});
