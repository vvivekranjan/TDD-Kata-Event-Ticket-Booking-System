import { EventCategory } from '../lib/constants';
import { EventDto } from '../types/api';
import { apiRequest } from './client';

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: EventCategory | '';
  from?: string;
  to?: string;
  minPriceCents?: number;
  maxPriceCents?: number;
}

export interface CreateEventPayload {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPriceCents: number;
  seatsAvailable: number;
}

export type UpdateEventPayload = Partial<Omit<CreateEventPayload, 'seatsAvailable'>>;

export function listEventsApi(): Promise<EventDto[]> {
  return apiRequest<EventDto[]>('/api/events');
}

export function searchEventsApi(filters: EventSearchFilters): Promise<EventDto[]> {
  const params = new URLSearchParams();

  if (filters.name) params.set('name', filters.name);
  if (filters.venue) params.set('venue', filters.venue);
  if (filters.category) params.set('category', filters.category);
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.minPriceCents !== undefined) params.set('minPrice', String(filters.minPriceCents));
  if (filters.maxPriceCents !== undefined) params.set('maxPrice', String(filters.maxPriceCents));

  const qs = params.toString();
  if (!qs) {
    return listEventsApi();
  }

  return apiRequest<EventDto[]>(`/api/events/search?${qs}`);
}

export function createEventApi(payload: CreateEventPayload): Promise<EventDto> {
  return apiRequest<EventDto>('/api/events', {
    method: 'POST',
    body: payload,
  });
}

export function updateEventApi(eventId: string, payload: UpdateEventPayload): Promise<EventDto> {
  return apiRequest<EventDto>(`/api/events/${eventId}`, {
    method: 'PUT',
    body: payload,
  });
}

export async function deleteEventApi(eventId: string): Promise<void> {
  await apiRequest<unknown>(`/api/events/${eventId}`, {
    method: 'DELETE',
  });
}

export function addSeatsApi(eventId: string, seats: number): Promise<EventDto> {
  return apiRequest<EventDto>(`/api/events/${eventId}/add-seats`, {
    method: 'POST',
    body: { seats },
  });
}
