import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError } from '../../api/client';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { CATEGORY_LABELS, EVENT_CATEGORIES } from '../../lib/constants';
import { toLocalInputFromUtcIso, toUtcIsoFromLocalInput } from '../../lib/formatters';
import { EventDto } from '../../types/api';
import {
  CreateAdminEventValues,
  createAdminEventSchema,
  editAdminEventSchema,
} from './adminEvent.schemas';
import { useCreateEventMutation, useUpdateEventMutation } from './useAdminEvents';

interface EventFormModalProps {
  isOpen: boolean;
  editingEvent: EventDto | null;
  onClose: () => void;
}

export function EventFormModal({ isOpen, editingEvent, onClose }: EventFormModalProps) {
  const isEdit = Boolean(editingEvent);
  const { showToast } = useToast();
  const createMutation = useCreateEventMutation();
  const updateMutation = useUpdateEventMutation();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateAdminEventValues>({
    resolver: zodResolver(isEdit ? editAdminEventSchema : createAdminEventSchema),
    defaultValues: {
      code: '',
      name: '',
      venue: '',
      category: 'CONCERT',
      startsAt: '',
      ticketPriceRupees: 0,
      seatsAvailable: 50,
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    setServerError(null);
    if (editingEvent) {
      reset({
        code: editingEvent.code,
        name: editingEvent.name,
        venue: editingEvent.venue,
        category: editingEvent.category,
        startsAt: toLocalInputFromUtcIso(editingEvent.startsAt),
        ticketPriceRupees: Number((editingEvent.ticketPriceCents / 100).toFixed(2)),
        seatsAvailable: editingEvent.seatsAvailable,
      });
    } else {
      reset({
        code: '',
        name: '',
        venue: '',
        category: 'CONCERT',
        startsAt: '',
        ticketPriceRupees: 0,
        seatsAvailable: 50,
      });
    }
  }, [isOpen, editingEvent, reset]);

  const onSubmit = async (values: CreateAdminEventValues) => {
    setServerError(null);
    const ticketPriceCents = Math.round(values.ticketPriceRupees * 100);
    const startsAtUtc = toUtcIsoFromLocalInput(values.startsAt);

    try {
      if (editingEvent) {
        await updateMutation.mutateAsync({
          eventId: editingEvent.id,
          payload: {
            code: values.code.trim().toUpperCase(),
            name: values.name.trim(),
            venue: values.venue.trim(),
            category: values.category,
            startsAt: startsAtUtc,
            ticketPriceCents,
          },
        });
        showToast(`Updated event ${values.name.trim()}`);
      } else {
        await createMutation.mutateAsync({
          code: values.code.trim().toUpperCase(),
          name: values.name.trim(),
          venue: values.venue.trim(),
          category: values.category,
          startsAt: startsAtUtc,
          ticketPriceCents,
          seatsAvailable: values.seatsAvailable,
        });
        showToast(`Created event ${values.name.trim()}`);
      }
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Failed to save event. Please try again.');
      }
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={isEdit ? 'Edit event' : 'Create event'}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        {serverError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {serverError}
          </div>
        )}

        <Input
          label="Event code"
          placeholder="ROCK-2026"
          error={errors.code?.message}
          {...register('code')}
        />

        <Input
          label="Event name"
          placeholder="Summer Music Festival"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Venue"
          placeholder="Main Stadium"
          error={errors.venue?.message}
          {...register('venue')}
        />

        <div className="space-y-1">
          <label htmlFor="event-category" className="block text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="event-category"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            {...register('category')}
          >
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
          {errors.category && (
            <p role="alert" className="text-xs font-medium text-red-600">
              {errors.category.message}
            </p>
          )}
        </div>

        <Input
          label="Starts at (local time)"
          type="datetime-local"
          error={errors.startsAt?.message}
          {...register('startsAt')}
        />

        <Input
          label="Ticket price (₹)"
          type="number"
          min="0"
          step="0.01"
          error={errors.ticketPriceRupees?.message}
          {...register('ticketPriceRupees')}
        />

        {!isEdit && (
          <Input
            label="Initial seats"
            type="number"
            min="0"
            step="1"
            error={errors.seatsAvailable?.message}
            {...register('seatsAvailable')}
          />
        )}

        <div className="flex justify-end gap-2 pt-3">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
