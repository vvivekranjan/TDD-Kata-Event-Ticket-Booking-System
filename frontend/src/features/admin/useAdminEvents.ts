import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CreateEventPayload,
  UpdateEventPayload,
  addSeatsApi,
  createEventApi,
  deleteEventApi,
  updateEventApi,
} from '../../api/events.api';

export function useCreateEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEventPayload) => createEventApi(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useUpdateEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, payload }: { eventId: string; payload: UpdateEventPayload }) =>
      updateEventApi(eventId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useDeleteEventMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (eventId: string) => deleteEventApi(eventId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}

export function useAddSeatsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, seats }: { eventId: string; seats: number }) =>
      addSeatsApi(eventId, seats),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });
}
