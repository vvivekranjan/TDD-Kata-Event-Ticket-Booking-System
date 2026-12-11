import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelBookingApi, getMyBookingsApi } from '../../api/bookings.api';

export function useMyBookingsQuery() {
  return useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: getMyBookingsApi,
  });
}

export function useCancelBookingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (bookingId: string) => cancelBookingApi(bookingId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['events'] }),
      ]);
    },
  });
}
