import { useEffect, useState } from 'react';
import { ApiError } from '../../api/client';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { formatCurrencyFromCents, formatDateTime } from '../../lib/formatters';
import { EventDto } from '../../types/api';
import { useBookEventMutation } from '../events/useEvents';

interface BookEventModalProps {
  event: EventDto | null;
  onClose: () => void;
}

export function BookEventModal({ event, onClose }: BookEventModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { showToast } = useToast();
  const bookMutation = useBookEventMutation();

  useEffect(() => {
    setQuantity(1);
    setErrorMessage(null);
  }, [event]);

  if (!event) {
    return null;
  }

  const maxSeats = event.seatsAvailable;
  const totalCents = event.ticketPriceCents * quantity;

  const updateQuantity = (next: number) => {
    if (Number.isNaN(next)) return;
    const clamped = Math.max(1, Math.min(maxSeats, Math.trunc(next)));
    setQuantity(clamped);
  };

  const handleConfirm = async () => {
    setErrorMessage(null);
    try {
      await bookMutation.mutateAsync({ eventId: event.id, tickets: quantity });
      showToast(`Booked ${quantity} ${quantity === 1 ? 'ticket' : 'tickets'} for ${event.name}`);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Could not complete booking. Please try again.');
      }
    }
  };

  return (
    <Modal isOpen={Boolean(event)} onClose={onClose} title={`Book: ${event.name}`}>
      <div className="space-y-4">
        <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
          <p className="font-medium text-slate-900">
            {event.venue} · {event.code}
          </p>
          <p className="mt-0.5">{formatDateTime(event.startsAt)}</p>
          <p className="mt-1">
            {formatCurrencyFromCents(event.ticketPriceCents)} per ticket · {maxSeats} seats
            available
          </p>
        </div>

        <div>
          <label htmlFor="ticket-quantity" className="block text-sm font-medium text-slate-700">
            Number of tickets
          </label>
          <div className="mt-2 flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              aria-label="Decrease tickets"
              disabled={quantity <= 1 || bookMutation.isPending}
              onClick={() => updateQuantity(quantity - 1)}
            >
              −
            </Button>
            <input
              id="ticket-quantity"
              type="number"
              min={1}
              max={maxSeats}
              value={quantity}
              onChange={(e) => updateQuantity(Number(e.target.value))}
              className="w-20 rounded-lg border border-slate-300 px-3 py-1.5 text-center text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
            <Button
              variant="secondary"
              size="sm"
              aria-label="Increase tickets"
              disabled={quantity >= maxSeats || bookMutation.isPending}
              onClick={() => updateQuantity(quantity + 1)}
            >
              +
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-3">
          <span className="text-sm font-medium text-slate-600">Total</span>
          <span data-testid="booking-total" className="text-lg font-bold text-slate-900">
            {formatCurrencyFromCents(totalCents)}
          </span>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={bookMutation.isPending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleConfirm} isLoading={bookMutation.isPending}>
            Confirm booking
          </Button>
        </div>
      </div>
    </Modal>
  );
}
