import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../lib/constants';
import { server } from '../test/mswServer';
import { renderApp } from '../test/testUtils';

describe('AdminRoute and navbar role visibility', () => {
  it('redirects unauthenticated visitors from /admin/events to /login', () => {
    renderApp({ initialRoute: '/admin/events' });
    expect(screen.getByRole('heading', { name: /sign in to tickethub/i })).toBeInTheDocument();
  });

  it('shows 403 Forbidden and hides Admin nav link for regular USER', () => {
    renderApp({
      initialRoute: '/admin/events',
      auth: {
        token: 'user-jwt',
        user: {
          id: 'u1',
          name: 'Regular User',
          email: 'user@example.com',
          role: 'USER',
          createdAt: '2026-12-11T00:00:00.000Z',
        },
      },
    });

    expect(screen.getByText(/403 forbidden/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /admin access required/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^admin$/i })).not.toBeInTheDocument();
  });

  it('renders admin page and Admin nav link for ADMIN', async () => {
    server.use(http.get(`${API_BASE_URL}/api/events`, () => HttpResponse.json([])));

    renderApp({
      initialRoute: '/admin/events',
      auth: {
        token: 'admin-jwt',
        user: {
          id: 'a1',
          name: 'Admin User',
          email: 'admin@example.com',
          role: 'ADMIN',
          createdAt: '2026-12-11T00:00:00.000Z',
        },
      },
    });

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^admin$/i })).toBeInTheDocument();
  });
});
