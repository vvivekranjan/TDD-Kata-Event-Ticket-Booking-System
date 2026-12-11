import { Event, Prisma, PrismaClient } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../shared/errors/AppError';
import { isValidUuid } from '../../shared/utils/uuid';
import { CreateEventInput, SearchEventsQuery, UpdateEventInput } from './events.schemas';

/** Business logic for managing and searching events. */
export class EventsService {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateEventInput): Promise<Event> {
    const existing = await this.prisma.event.findUnique({ where: { code: input.code } });
    if (existing) {
      throw new ConflictError('Event code is already taken', 'EVENT_CODE_TAKEN');
    }

    return this.prisma.event.create({ data: input });
  }

  async listUpcoming(): Promise<Event[]> {
    return this.prisma.event.findMany({
      where: { startsAt: { gt: new Date() } },
      orderBy: { startsAt: 'asc' },
    });
  }

  async search(filters: SearchEventsQuery): Promise<Event[]> {
    const startsAtFilter: Prisma.DateTimeFilter = {
      gt: new Date(),
      ...(filters.from ? { gte: filters.from } : {}),
      ...(filters.to ? { lte: filters.to } : {}),
    };

    const priceFilter: Prisma.IntFilter | undefined =
      filters.minPrice !== undefined || filters.maxPrice !== undefined
        ? {
            ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
            ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
          }
        : undefined;

    const where: Prisma.EventWhereInput = {
      startsAt: startsAtFilter,
      ...(filters.name ? { name: { contains: filters.name, mode: 'insensitive' } } : {}),
      ...(filters.venue ? { venue: { contains: filters.venue, mode: 'insensitive' } } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(priceFilter ? { ticketPriceCents: priceFilter } : {}),
    };

    return this.prisma.event.findMany({
      where,
      orderBy: { startsAt: 'asc' },
    });
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    await this.findByIdOrThrow(id);

    if (input.code) {
      const existingWithCode = await this.prisma.event.findUnique({ where: { code: input.code } });
      if (existingWithCode && existingWithCode.id !== id) {
        throw new ConflictError('Event code is already taken', 'EVENT_CODE_TAKEN');
      }
    }

    return this.prisma.event.update({
      where: { id },
      data: input,
    });
  }

  async remove(id: string): Promise<void> {
    await this.findByIdOrThrow(id);
    await this.prisma.event.delete({ where: { id } });
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    await this.findByIdOrThrow(id);
    return this.prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  }

  private async findByIdOrThrow(id: string): Promise<Event> {
    if (!isValidUuid(id)) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    return event;
  }
}
