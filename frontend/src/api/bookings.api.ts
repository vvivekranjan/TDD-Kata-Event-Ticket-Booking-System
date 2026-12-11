import { BookingDto } from '../types/api';
import { apiRequest } from './client';

export function bookEventApi(eventId: string, tickets: number): Promise<BookingDto> {
  return apiRequest<BookingDto>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  });
}
