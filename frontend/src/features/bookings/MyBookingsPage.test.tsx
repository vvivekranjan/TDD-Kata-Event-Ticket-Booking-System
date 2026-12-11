import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../lib/constants';
import { server } from '../../test/mswServer';
import { renderApp } from '../../test/testUtils';
import { BookingDto } from '../../types/api';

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

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const bookingsFixture: BookingDto[] = [
  {
    id: 'b-upcoming-confirmed',
    userId: 'u1',
    eventId: 'e1',
    tickets: 2,
    unitPriceCents: 15000,
    totalPriceCents: 30000,
    status: 'CONFIRMED',
    bookedAt: '2026-12-11T00:00:00.000Z',
    cancelledAt: null,
    event: {
      id: 'e1',
      name: 'Upcoming Confirmed Concert',
      code: 'UP-1',
      venue: 'Arena A',
      startsAt: futureIso,
    },
  },
  {
    id: 'b-cancelled',
    userId: 'u1',
    eventId: 'e2',
    tickets: 1,
    unitPriceCents: 10000,
    totalPriceCents: 10000,
    status: 'CANCELLED',
    bookedAt: '2026-12-10T00:00:00.000Z',
    cancelledAt: '2026-12-10T01:00:00.000Z',
    event: {
      id: 'e2',
      name: 'Already Cancelled Show',
      code: 'CAN-1',
      venue: 'Arena B',
      startsAt: futureIso,
    },
  },
  {
    id: 'b-started',
    userId: 'u1',
    eventId: 'e3',
    tickets: 1,
    unitPriceCents: 12000,
    totalPriceCents: 12000,
    status: 'CONFIRMED',
    bookedAt: '2026-12-09T00:00:00.000Z',
    cancelledAt: null,
    event: {
      id: 'e3',
      name: 'Started Past Event',
      code: 'PAST-1',
      venue: 'Arena C',
      startsAt: pastIso,
    },
  },
];

describe('MyBookingsPage', () => {
  it('shows Cancel button ONLY when status is CONFIRMED and event has not started', async () => {
    server.use(
      http.get(`${API_BASE_URL}/api/bookings/me`, () => HttpResponse.json(bookingsFixture)),
    );

    renderApp({ initialRoute: '/bookings', auth });

    expect(await screen.findByText('Upcoming Confirmed Concert')).toBeInTheDocument();
    expect(screen.getByText('Already Cancelled Show')).toBeInTheDocument();
    expect(screen.getByText('Started Past Event')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
  });

  it('opens confirm dialog and cancels booking on confirmation', async () => {
    const user = userEvent.setup();
    let currentBookings = [...bookingsFixture];

    server.use(
      http.get(`${API_BASE_URL}/api/bookings/me`, () => HttpResponse.json(currentBookings)),
      http.post(`${API_BASE_URL}/api/bookings/b-upcoming-confirmed/cancel`, () => {
        const updated: BookingDto = {
          ...currentBookings[0],
          status: 'CANCELLED',
          cancelledAt: new Date().toISOString(),
        };
        currentBookings = [updated, currentBookings[1], currentBookings[2]];
        return HttpResponse.json(updated);
      }),
    );

    renderApp({ initialRoute: '/bookings', auth });

    const cancelBtn = await screen.findByRole('button', { name: /cancel booking/i });
    await user.click(cancelBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('status')).toHaveTextContent(/cancelled booking/i);
  });

  it('shows empty state when user has no bookings', async () => {
    server.use(http.get(`${API_BASE_URL}/api/bookings/me`, () => HttpResponse.json([])));

    renderApp({ initialRoute: '/bookings', auth });

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
