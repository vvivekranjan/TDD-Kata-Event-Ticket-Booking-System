import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../../lib/constants';
import { server } from '../../test/mswServer';
import { renderApp } from '../../test/testUtils';
import { EventDto } from '../../types/api';

const adminAuth = {
  token: 'admin-jwt',
  user: {
    id: 'a1',
    name: 'Admin',
    email: 'admin@example.com',
    role: 'ADMIN' as const,
    createdAt: '2026-12-11T00:00:00.000Z',
  },
};

const existingEvent: EventDto = {
  id: 'e1',
  code: 'CONF-1',
  name: 'TypeScript Conf',
  venue: 'Main Hall',
  category: 'CONFERENCE',
  startsAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPriceCents: 19900,
  seatsAvailable: 100,
  createdAt: '2026-12-11T00:00:00.000Z',
  updatedAt: '2026-12-11T00:00:00.000Z',
};

describe('AdminEventsPage', () => {
  it('supports creating, editing (without seatsAvailable), adding seats, and deleting an event', async () => {
    const user = userEvent.setup();
    let events = [existingEvent];
    let lastCreatePayload: Record<string, unknown> | null = null;
    let lastUpdatePayload: Record<string, unknown> | null = null;

    server.use(
      http.get(`${API_BASE_URL}/api/events`, () => HttpResponse.json(events)),
      http.post(`${API_BASE_URL}/api/events`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        lastCreatePayload = body;
        const created: EventDto = {
          id: 'e2',
          code: String(body.code),
          name: String(body.name),
          venue: String(body.venue),
          category: body.category as EventDto['category'],
          startsAt: String(body.startsAt),
          ticketPriceCents: Number(body.ticketPriceCents),
          seatsAvailable: Number(body.seatsAvailable),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        events = [...events, created];
        return HttpResponse.json(created, { status: 201 });
      }),
      http.put(`${API_BASE_URL}/api/events/${existingEvent.id}`, async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        lastUpdatePayload = body;
        const updated = { ...existingEvent, ...body };
        events = events.map((e) => (e.id === existingEvent.id ? updated : e));
        return HttpResponse.json(updated);
      }),
      http.post(`${API_BASE_URL}/api/events/${existingEvent.id}/add-seats`, async ({ request }) => {
        const body = (await request.json()) as { seats: number };
        const updated = {
          ...existingEvent,
          seatsAvailable: existingEvent.seatsAvailable + body.seats,
        };
        events = events.map((e) => (e.id === existingEvent.id ? updated : e));
        return HttpResponse.json(updated);
      }),
      http.delete(`${API_BASE_URL}/api/events/${existingEvent.id}`, () => {
        events = events.filter((e) => e.id !== existingEvent.id);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    renderApp({ initialRoute: '/admin/events', auth: adminAuth });

    expect(await screen.findByText('TypeScript Conf')).toBeInTheDocument();

    // 1. Create event
    await user.click(screen.getByRole('button', { name: /\+ create event/i }));
    await user.type(screen.getByLabelText(/event code/i), 'rock-99');
    await user.type(screen.getByLabelText(/event name/i), 'Rock Finale');
    await user.type(screen.getByLabelText(/venue/i), 'Open Arena');
    const futureLocal = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);
    await user.type(screen.getByLabelText(/starts at/i), futureLocal);
    const priceInput = screen.getByLabelText(/ticket price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '250');
    const seatsInput = screen.getByLabelText(/initial seats/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '75');
    await user.click(screen.getByRole('button', { name: /^create event$/i }));

    await waitFor(() => {
      expect(screen.getByText('Rock Finale')).toBeInTheDocument();
    });
    expect(lastCreatePayload).toMatchObject({
      code: 'ROCK-99',
      ticketPriceCents: 25000,
      seatsAvailable: 75,
    });

    // 2. Edit event (seatsAvailable must not be in modal or PUT payload)
    const editButtons = screen.getAllByRole('button', { name: /^edit$/i });
    await user.click(editButtons[0]);
    expect(screen.queryByLabelText(/initial seats/i)).not.toBeInTheDocument();
    const nameInput = screen.getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'TypeScript Conf Updated');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() => {
      expect(screen.getByText('TypeScript Conf Updated')).toBeInTheDocument();
    });
    expect(lastUpdatePayload).not.toHaveProperty('seatsAvailable');

    // 3. Add seats
    const addSeatsButtons = screen.getAllByRole('button', { name: /add seats/i });
    await user.click(addSeatsButtons[0]);
    const addSeatsDialog = screen.getByRole('dialog');
    const seatsToAddInput = within(addSeatsDialog).getByLabelText(/seats to add/i);
    await user.clear(seatsToAddInput);
    await user.type(seatsToAddInput, '25');
    await user.click(within(addSeatsDialog).getByRole('button', { name: /^add seats$/i }));

    await waitFor(() => {
      expect(screen.getByText('125')).toBeInTheDocument();
    });

    // 4. Delete event
    const deleteButtons = screen.getAllByRole('button', { name: /^delete$/i });
    await user.click(deleteButtons[0]);
    const deleteDialog = screen.getByRole('dialog');
    await user.click(within(deleteDialog).getByRole('button', { name: /^delete event$/i }));

    await waitFor(() => {
      expect(screen.queryByText('TypeScript Conf Updated')).not.toBeInTheDocument();
    });
  });
});
