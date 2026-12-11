import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../lib/constants';
import { server } from '../../test/mswServer';
import { renderApp } from '../../test/testUtils';

describe('RegisterPage', () => {
  it('validates password length and creates account on valid submission', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/api/auth/register`, () =>
        HttpResponse.json(
          {
            token: 'jwt-new-user',
            user: {
              id: 'u2',
              name: 'Bob',
              email: 'bob@example.com',
              role: 'USER',
              createdAt: '2026-12-11T00:00:00.000Z',
            },
          },
          { status: 201 },
        ),
      ),
      http.get(`${API_BASE_URL}/api/events`, () => HttpResponse.json([])),
    );

    renderApp({ initialRoute: '/register' });

    await user.type(screen.getByLabelText(/full name/i), 'Bob');
    await user.type(screen.getByLabelText(/email/i), 'bob@example.com');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'longpassword123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByRole('heading', { name: /^upcoming events$/i })).toBeInTheDocument();
  });
});
