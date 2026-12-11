import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../lib/constants';
import { server } from '../../test/mswServer';
import { renderApp } from '../../test/testUtils';
import { EventDto } from '../../types/api';

const auth = {
  token: 'user-jwt',
  user: {
    id: 'u1',
    name: 'Alice',
    email: 'alice@example.com',
    role: 'USER' as const,
    createdAt: '2026-12-11T00:00:00.000Z',
  },
};

const eventsFixture: EventDto[] = [
  {
    id: 'e1',
    code: 'ROCK-01',
    name: 'Midnight Electric Live',
    venue: 'Palace Grounds',
    category: 'CONCERT',
    startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPriceCents: 14900,
    seatsAvailable: 20,
    createdAt: '2026-12-11T00:00:00.000Z',
    updatedAt: '2026-12-11T00:00:00.000Z',
  },
];

describe('EventsPage', () => {
  it('loads upcoming events, reads URL filters (converting rupees to cents), and clears filters', async () => {
    const user = userEvent.setup();
    let seenSearchParams = '';

    server.use(
      http.get(`${API_BASE_URL}/api/events`, () => HttpResponse.json(eventsFixture)),
      http.get(`${API_BASE_URL}/api/events/search`, ({ request }) => {
        seenSearchParams = new URL(request.url).searchParams.toString();
        return HttpResponse.json(eventsFixture);
      }),
    );

    renderApp({
      initialRoute: '/events?category=CONCERT&minPrice=100',
      auth,
    });

    expect(await screen.findByText('Midnight Electric Live')).toBeInTheDocument();
    expect(seenSearchParams).toContain('category=CONCERT');
    expect(seenSearchParams).toContain('minPrice=10000');

    await user.click(screen.getByRole('button', { name: /^clear$/i }));

    await waitFor(() => {
      expect((screen.getByLabelText(/category/i) as HTMLSelectElement).value).toBe('');
      expect((screen.getByLabelText(/min price/i) as HTMLInputElement).value).toBe('');
    });
  });

  it('shows empty state when no events match and error state with retry on failure', async () => {
    const user = userEvent.setup();
    let shouldFail = true;

    server.use(
      http.get(`${API_BASE_URL}/api/events`, () => {
        if (shouldFail) {
          return HttpResponse.json(
            { error: { code: 'SERVER_ERROR', message: 'Database unavailable' } },
            { status: 500 },
          );
        }
        return HttpResponse.json([]);
      }),
    );

    renderApp({ initialRoute: '/events', auth });

    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');

    shouldFail = false;
    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText(/no upcoming events found/i)).toBeInTheDocument();
  });
});
