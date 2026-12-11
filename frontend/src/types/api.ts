import { EventCategory } from '../lib/constants';

export type Role = 'USER' | 'ADMIN';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface EventDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: string;
  ticketPriceCents: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventSummaryDto {
  id: string;
  name: string;
  code: string;
  venue: string;
  startsAt: string;
}

export interface BookingDto {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  unitPriceCents: number;
  totalPriceCents: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: EventSummaryDto;
}

export interface ApiErrorDetail {
  path: string;
  message: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
