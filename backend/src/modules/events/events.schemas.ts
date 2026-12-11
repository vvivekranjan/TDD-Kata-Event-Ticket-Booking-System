import { z } from 'zod';

export const eventCategorySchema = z.enum(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE']);

const futureDateSchema = z.coerce
  .date()
  .refine((date) => date.getTime() > Date.now(), { message: 'startsAt must be in the future' });

export const createEventSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Code is required')
    .transform((val) => val.toUpperCase()),
  name: z.string().trim().min(1, 'Name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: eventCategorySchema,
  startsAt: futureDateSchema,
  ticketPriceCents: z.number().int().min(0),
  seatsAvailable: z.number().int().min(0),
});

export const updateEventSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, 'Code is required')
      .transform((val) => val.toUpperCase()),
    name: z.string().trim().min(1, 'Name is required'),
    venue: z.string().trim().min(1, 'Venue is required'),
    category: eventCategorySchema,
    startsAt: futureDateSchema,
    ticketPriceCents: z.number().int().min(0),
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1),
});

function emptyStringToUndefined(val: unknown): unknown {
  if (typeof val === 'string' && val.trim() === '') {
    return undefined;
  }
  return val;
}

function parseQueryDate(endOfDay: boolean) {
  return z.preprocess(
    emptyStringToUndefined,
    z
      .string()
      .trim()
      .transform((val, ctx) => {
        const iso = /^\d{4}-\d{2}-\d{2}$/.test(val)
          ? `${val}${endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z'}`
          : val;
        const parsed = new Date(iso);
        if (Number.isNaN(parsed.getTime())) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Invalid ISO date' });
          return z.NEVER;
        }
        return parsed;
      })
      .optional(),
  );
}

export const searchEventsQuerySchema = z
  .object({
    name: z.preprocess(emptyStringToUndefined, z.string().trim().min(1).optional()),
    venue: z.preprocess(emptyStringToUndefined, z.string().trim().min(1).optional()),
    category: z.preprocess(emptyStringToUndefined, eventCategorySchema.optional()),
    from: parseQueryDate(false),
    to: parseQueryDate(true),
    minPrice: z.preprocess(emptyStringToUndefined, z.coerce.number().int().min(0).optional()),
    maxPrice: z.preprocess(emptyStringToUndefined, z.coerce.number().int().min(0).optional()),
  })
  .superRefine((data, ctx) => {
    if (data.from && data.to && data.from.getTime() > data.to.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['from'],
        message: 'from date must not be after to date',
      });
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice must not exceed maxPrice',
      });
    }
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
