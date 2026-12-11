import { BookingDto } from '../types/api';
import { apiRequest } from './client';

export function bookEventApi(eventId: string, tickets: number): Promise<BookingDto> {
  return apiRequest<BookingDto>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  });
}

export function getMyBookingsApi(): Promise<BookingDto[]> {
  return apiRequest<BookingDto[]>('/api/bookings/me');
}

export function cancelBookingApi(bookingId: string): Promise<BookingDto> {
  return apiRequest<BookingDto>(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
