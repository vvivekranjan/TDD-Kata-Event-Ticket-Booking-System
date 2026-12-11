import { Booking, PrismaClient } from '@prisma/client';
import { ConflictError, ForbiddenError, NotFoundError } from '../../shared/errors/AppError';
import { isValidUuid } from '../../shared/utils/uuid';
import { calculateTotalPriceCents } from './bookings.schemas';

const eventSummarySelect = {
  id: true,
  name: true,
  code: true,
  venue: true,
  startsAt: true,
} as const;

export interface EventSummary {
  id: string;
  name: string;
  code: string;
  venue: string;
  startsAt: Date;
}

export type BookingWithEvent = Booking & {
  event: EventSummary;
};

/** Business logic for ticket booking, listing, and atomic cancellation. */
export class BookingsService {
  constructor(private readonly prisma: PrismaClient) {}

  async book(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    if (!isValidUuid(eventId)) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();

      const updated = await tx.event.updateMany({
        where: {
          id: eventId,
          seatsAvailable: { gte: tickets },
          startsAt: { gt: now },
        },
        data: {
          seatsAvailable: { decrement: tickets },
        },
      });

      if (updated.count === 0) {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
        }
        if (event.startsAt.getTime() <= now.getTime()) {
          throw new ConflictError('Event has already started', 'EVENT_STARTED');
        }
        throw new ConflictError('Not enough seats available', 'INSUFFICIENT_SEATS');
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
      const unitPriceCents = event.ticketPriceCents;
      const totalPriceCents = calculateTotalPriceCents(unitPriceCents, tickets);

      return tx.booking.create({
        data: {
          userId,
          eventId,
          tickets,
          unitPriceCents,
          totalPriceCents,
          status: 'CONFIRMED',
        },
        include: {
          event: { select: eventSummarySelect },
        },
      });
    });
  }

  async listForUser(userId: string): Promise<BookingWithEvent[]> {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
      include: {
        event: { select: eventSummarySelect },
      },
    });
  }

  async cancel(userId: string, bookingId: string): Promise<BookingWithEvent> {
    if (!isValidUuid(bookingId)) {
      throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
    }

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: true },
      });

      if (!booking) {
        throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
      }

      if (booking.userId !== userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (booking.event.startsAt.getTime() <= now.getTime()) {
        throw new ConflictError('Event has already started', 'EVENT_STARTED');
      }

      const updated = await tx.booking.updateMany({
        where: { id: bookingId, status: 'CONFIRMED' },
        data: { status: 'CANCELLED', cancelledAt: now },
      });

      if (updated.count === 0) {
        throw new ConflictError('Booking is already cancelled', 'BOOKING_ALREADY_CANCELLED');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
        include: { event: { select: eventSummarySelect } },
      });
    });
  }
}
