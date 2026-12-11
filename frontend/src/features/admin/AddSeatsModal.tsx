import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError } from '../../api/client';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { EventDto } from '../../types/api';
import { AddSeatsFormValues, addSeatsFormSchema } from './adminEvent.schemas';
import { useAddSeatsMutation } from './useAdminEvents';

interface AddSeatsModalProps {
  event: EventDto | null;
  onClose: () => void;
}

export function AddSeatsModal({ event, onClose }: AddSeatsModalProps) {
  const { showToast } = useToast();
  const addSeatsMutation = useAddSeatsMutation();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddSeatsFormValues>({
    resolver: zodResolver(addSeatsFormSchema),
    defaultValues: { seats: 10 },
  });

  useEffect(() => {
    if (event) {
      setServerError(null);
      reset({ seats: 10 });
    }
  }, [event, reset]);

  if (!event) {
    return null;
  }

  const onSubmit = async (values: AddSeatsFormValues) => {
    setServerError(null);
    try {
      await addSeatsMutation.mutateAsync({ eventId: event.id, seats: values.seats });
      showToast(`Added ${values.seats} seats to ${event.name}`);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError('Could not add seats. Please try again.');
      }
    }
  };

  return (
    <Modal isOpen={Boolean(event)} onClose={onClose} title={`Add seats: ${event.name}`}>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <p className="text-sm text-slate-600">
          Current seats available:{' '}
          <span className="font-semibold text-slate-900">{event.seatsAvailable}</span>
        </p>

        {serverError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {serverError}
          </div>
        )}

        <Input
          label="Seats to add"
          type="number"
          min="1"
          step="1"
          error={errors.seats?.message}
          {...register('seats')}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            Add seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
