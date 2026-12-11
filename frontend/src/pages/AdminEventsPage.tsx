import { useState } from 'react';
import { ApiError } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Spinner } from '../components/ui/Spinner';
import { useToast } from '../components/ui/Toast';
import { AddSeatsModal } from '../features/admin/AddSeatsModal';
import { EventFormModal } from '../features/admin/EventFormModal';
import { useDeleteEventMutation } from '../features/admin/useAdminEvents';
import { useEventsQuery } from '../features/events/useEvents';
import { CATEGORY_LABELS } from '../lib/constants';
import { formatCurrencyFromCents, formatDateTime } from '../lib/formatters';
import { EventDto } from '../types/api';

export function AdminEventsPage() {
  const { data: events, isLoading, isError, error, refetch } = useEventsQuery({});
  const deleteMutation = useDeleteEventMutation();
  const { showToast } = useToast();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventDto | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventDto | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventDto | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingEvent(null);
    setIsFormOpen(true);
  };

  const openEditModal = (event: EventDto) => {
    setEditingEvent(event);
    setIsFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deletingEvent.id);
      showToast(`Deleted event ${deletingEvent.name}`);
      setDeletingEvent(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setDeleteError(err.message);
      } else {
        setDeleteError('Failed to delete event. Please try again.');
      }
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Events</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create upcoming events, update details, add seats, or remove events.
          </p>
        </div>

        <Button variant="primary" onClick={openCreateModal}>
          + Create event
        </Button>
      </div>

      {isLoading && <Spinner label="Loading events..." />}

      {isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error instanceof ApiError ? error.message : 'Failed to load events.'}</span>
          <Button variant="secondary" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      )}

      {!isLoading && !isError && events && events.length === 0 && (
        <EmptyState
          title="No upcoming events"
          description="Create your first event to make it available for booking."
          action={<Button onClick={openCreateModal}>Create event</Button>}
        />
      )}

      {!isLoading && !isError && events && events.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Event
                </th>
                <th scope="col" className="px-4 py-3">
                  Category
                </th>
                <th scope="col" className="px-4 py-3">
                  Venue
                </th>
                <th scope="col" className="px-4 py-3">
                  Starts
                </th>
                <th scope="col" className="px-4 py-3">
                  Price
                </th>
                <th scope="col" className="px-4 py-3">
                  Seats
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {events.map((event) => (
                <tr key={event.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{event.name}</div>
                    <div className="font-mono text-xs text-slate-500">{event.code}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="indigo">{CATEGORY_LABELS[event.category]}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{event.venue}</td>
                  <td className="px-4 py-3 text-slate-700">{formatDateTime(event.startsAt)}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {formatCurrencyFromCents(event.ticketPriceCents)}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{event.seatsAvailable}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="sm" onClick={() => openEditModal(event)}>
                        Edit
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => setSeatsEvent(event)}>
                        Add seats
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          setDeleteError(null);
                          setDeletingEvent(event);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <EventFormModal
        isOpen={isFormOpen}
        editingEvent={editingEvent}
        onClose={() => setIsFormOpen(false)}
      />

      <AddSeatsModal event={seatsEvent} onClose={() => setSeatsEvent(null)} />

      <ConfirmDialog
        isOpen={Boolean(deletingEvent)}
        title="Delete event?"
        description={
          deletingEvent
            ? `Delete ${deletingEvent.name} (${deletingEvent.code})? Any existing bookings for this event will also be deleted.`
            : ''
        }
        confirmLabel="Delete event"
        cancelLabel="Cancel"
        isLoading={deleteMutation.isPending}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeletingEvent(null)}
      />
    </section>
  );
}
