import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../components/ui/Toast';
import { API_BASE_URL } from '../../lib/constants';
import { formatCurrencyFromCents } from '../../lib/formatters';
import { server } from '../../test/mswServer';
import { EventDto } from '../../types/api';
import { BookEventModal } from './BookEventModal';

const sampleEvent: EventDto = {
  id: 'evt-1',
  code: 'CONF-2026',
  name: 'Tech Summit',
  venue: 'Convention Hall',
  category: 'CONFERENCE',
  startsAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPriceCents: 25000,
  seatsAvailable: 3,
  createdAt: '2026-12-11T00:00:00.000Z',
  updatedAt: '2026-12-11T00:00:00.000Z',
};

function renderModal(event: EventDto | null, onClose = vi.fn()) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return {
    onClose,
    ...render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <BookEventModal event={event} onClose={onClose} />
        </ToastProvider>
      </QueryClientProvider>,
    ),
  };
}

describe('BookEventModal', () => {
  it('enforces quantity bounds (1..seatsAvailable) and updates live total price', async () => {
    const user = userEvent.setup();
    renderModal(sampleEvent);

    const decBtn = screen.getByRole('button', { name: /decrease tickets/i });
    const incBtn = screen.getByRole('button', { name: /increase tickets/i });
    const qtyInput = screen.getByLabelText(/number of tickets/i) as HTMLInputElement;
    const totalEl = screen.getByTestId('booking-total');

    expect(qtyInput.value).toBe('1');
    expect(decBtn).toBeDisabled();
    expect(incBtn).toBeEnabled();
    expect(totalEl).toHaveTextContent(formatCurrencyFromCents(25000));

    await user.click(incBtn);
    expect(qtyInput.value).toBe('2');
    expect(decBtn).toBeEnabled();
    expect(totalEl).toHaveTextContent(formatCurrencyFromCents(50000));

    await user.click(incBtn);
    expect(qtyInput.value).toBe('3');
    expect(incBtn).toBeDisabled();
    expect(totalEl).toHaveTextContent(formatCurrencyFromCents(75000));

    await user.click(decBtn);
    expect(qtyInput.value).toBe('2');
    expect(incBtn).toBeEnabled();
  });

  it('submits booking, shows success toast, and closes modal', async () => {
    const user = userEvent.setup();
    let capturedTickets = 0;

    server.use(
      http.post(`${API_BASE_URL}/api/events/${sampleEvent.id}/book`, async ({ request }) => {
        const body = (await request.json()) as { tickets: number };
        capturedTickets = body.tickets;
        return HttpResponse.json(
          {
            id: 'b1',
            userId: 'u1',
            eventId: sampleEvent.id,
            tickets: body.tickets,
            unitPriceCents: sampleEvent.ticketPriceCents,
            totalPriceCents: sampleEvent.ticketPriceCents * body.tickets,
            status: 'CONFIRMED',
            bookedAt: '2026-12-11T00:00:00.000Z',
            cancelledAt: null,
            event: {
              id: sampleEvent.id,
              name: sampleEvent.name,
              code: sampleEvent.code,
              venue: sampleEvent.venue,
              startsAt: sampleEvent.startsAt,
            },
          },
          { status: 201 },
        );
      }),
    );

    const { onClose } = renderModal(sampleEvent);

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(capturedTickets).toBe(2);
      expect(onClose).toHaveBeenCalled();
    });
    expect(screen.getByRole('status')).toHaveTextContent(/booked 2 tickets/i);
  });

  it('shows server error message when booking fails', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${API_BASE_URL}/api/events/${sampleEvent.id}/book`, () =>
        HttpResponse.json(
          { error: { code: 'INSUFFICIENT_SEATS', message: 'Not enough seats available' } },
          { status: 409 },
        ),
      ),
    );

    const { onClose } = renderModal(sampleEvent);

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats available');
    expect(onClose).not.toHaveBeenCalled();
  });
});
