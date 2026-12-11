import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Spinner } from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { useCancelBookingMutation, useMyBookingsQuery } from '../features/bookings/useBookings';
import { formatCurrencyFromCents, formatDateTime } from '../lib/formatters';
import { BookingDto } from '../types/api';

export function MyBookingsPage() {
  const { data: bookings, isLoading, isError, error, refetch } = useMyBookingsQuery();
  const cancelMutation = useCancelBookingMutation();
  const { showToast } = useToast();

  const [bookingToCancel, setBookingToCancel] = useState<BookingDto | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const canCancel = (booking: BookingDto) =>
    booking.status === 'CONFIRMED' && new Date(booking.event.startsAt).getTime() > Date.now();

  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    setCancelError(null);
    try {
      await cancelMutation.mutateAsync(bookingToCancel.id);
      showToast(`Cancelled booking for ${bookingToCancel.event.name}`);
      setBookingToCancel(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setCancelError(err.message);
      } else {
        setCancelError('Unable to cancel booking. Please try again.');
      }
    }
  };

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your confirmed and cancelled ticket bookings.
        </p>
      </div>

      {isLoading && <Spinner label="Loading your bookings..." />}

      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error instanceof ApiError ? error.message : 'Failed to load bookings.'}</span>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && bookings && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          description="Browse upcoming events to book your first tickets."
          action={
            <Link
              to="/events"
              className="inline-flex items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Browse events
            </Link>
          }
        />
      )}

      {!isLoading && !isError && bookings && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';
            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={isConfirmed ? 'green' : 'neutral'}>{booking.status}</Badge>
                    <span className="font-mono text-xs font-medium text-slate-500">
                      {booking.event.code}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">{booking.event.name}</h2>
                  <p className="text-sm text-slate-600">
                    {booking.event.venue} · Starts {formatDateTime(booking.event.startsAt)}
                  </p>
                  <p className="text-xs text-slate-500">
                    Booked on {formatDateTime(booking.bookedAt)}
                    {booking.cancelledAt &&
                      ` · Cancelled on ${formatDateTime(booking.cancelledAt)}`}
                  </p>
                </div>

                <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-sm text-slate-600">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-lg font-bold text-slate-900">
                      {formatCurrencyFromCents(booking.totalPriceCents)}
                    </p>
                  </div>

                  {canCancel(booking) && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        setCancelError(null);
                        setBookingToCancel(booking);
                      }}
                    >
                      Cancel booking
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(bookingToCancel)}
        title="Cancel booking?"
        description={
          bookingToCancel
            ? `Cancel your ${bookingToCancel.tickets} ${bookingToCancel.tickets === 1 ? 'ticket' : 'tickets'} for ${bookingToCancel.event.name}? Your seats will be released.`
            : ''
        }
        confirmLabel="Confirm cancellation"
        cancelLabel="Keep booking"
        isLoading={cancelMutation.isPending}
        errorMessage={cancelError}
        onConfirm={handleConfirmCancel}
        onClose={() => setBookingToCancel(null)}
      />
    </section>
  );
}
