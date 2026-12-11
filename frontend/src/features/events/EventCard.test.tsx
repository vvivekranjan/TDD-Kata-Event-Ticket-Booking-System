import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventDto } from '../../types/api';
import { EventCard } from './EventCard';

const baseEvent: EventDto = {
  id: 'e1',
  code: 'ROCK-01',
  name: 'Rock Concert',
  venue: 'Main Arena',
  category: 'CONCERT',
  startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  ticketPriceCents: 15000,
  seatsAvailable: 10,
  createdAt: '2026-12-11T00:00:00.000Z',
  updatedAt: '2026-12-11T00:00:00.000Z',
};

describe('EventCard', () => {
  it('enables Book tickets button for upcoming event with available seats', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} onBook={onBook} />);

    const btn = screen.getByRole('button', { name: /book tickets/i });
    expect(btn).toBeEnabled();

    await user.click(btn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables button with "Sold out" when seatsAvailable is 0', () => {
    render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBook={vi.fn()} />);

    const btn = screen.getByRole('button', { name: /sold out/i });
    expect(btn).toBeDisabled();
  });

  it('disables button with "Event started" when startsAt is in the past', () => {
    const pastIso = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    render(<EventCard event={{ ...baseEvent, startsAt: pastIso }} onBook={vi.fn()} />);

    const btn = screen.getByRole('button', { name: /event started/i });
    expect(btn).toBeDisabled();
  });
});
