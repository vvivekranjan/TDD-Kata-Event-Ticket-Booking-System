import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL, AUTH_STORAGE_KEY } from '../../lib/constants';
import { server } from '../../test/mswServer';
import { renderApp } from '../../test/testUtils';

describe('LoginPage', () => {
  it('shows validation errors for invalid email and empty password', async () => {
    const user = userEvent.setup();
    renderApp({ initialRoute: '/login' });

    await user.type(screen.getByLabelText(/email/i), 'not-an-email');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/enter a valid email address/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });

  it('logs in via API, stores auth in localStorage, and navigates to /events', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/api/auth/login`, () =>
        HttpResponse.json({
          token: 'jwt-token-123',
          user: {
            id: 'u1',
            name: 'Alice',
            email: 'alice@example.com',
            role: 'USER',
            createdAt: '2026-12-11T00:00:00.000Z',
          },
        }),
      ),
      http.get(`${API_BASE_URL}/api/events`, () => HttpResponse.json([])),
    );

    renderApp({ initialRoute: '/login' });

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('heading', { name: /^upcoming events$/i })).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) ?? '{}');
    expect(stored.token).toBe('jwt-token-123');
  });

  it('displays server error message on 401 without redirecting', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/api/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
          { status: 401 },
        ),
      ),
    );

    renderApp({ initialRoute: '/login' });

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    });
    expect(screen.getByRole('heading', { name: /sign in to tickethub/i })).toBeInTheDocument();
  });
});
