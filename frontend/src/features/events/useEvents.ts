import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookEventApi } from '../../api/bookings.api';
import { EventSearchFilters, searchEventsApi } from '../../api/events.api';

export function useEventsQuery(filters: EventSearchFilters, enabled = true) {
  return useQuery({
    queryKey: ['events', filters],
    queryFn: () => searchEventsApi(filters),
    enabled,
  });
}

export function useBookEventMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ eventId, tickets }: { eventId: string; tickets: number }) =>
      bookEventApi(eventId, tickets),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] }),
      ]);
    },
  });
}
