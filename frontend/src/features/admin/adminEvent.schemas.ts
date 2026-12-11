import { z } from 'zod';
import { EVENT_CATEGORIES } from '../../lib/constants';

const baseEventFields = {
  code: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(1, 'Event name is required'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.enum(EVENT_CATEGORIES),
  startsAt: z
    .string()
    .min(1, 'Start date and time is required')
    .refine(
      (val) => {
        const d = new Date(val);
        return !Number.isNaN(d.getTime()) && d.getTime() > Date.now();
      },
      { message: 'Start time must be in the future' },
    ),
  ticketPriceRupees: z.coerce
    .number({ invalid_type_error: 'Enter a valid price' })
    .min(0, 'Price must be 0 or greater'),
};

export const createAdminEventSchema = z.object({
  ...baseEventFields,
  seatsAvailable: z.coerce
    .number({ invalid_type_error: 'Enter a valid seat count' })
    .int('Seats must be a whole number')
    .min(0, 'Seats must be 0 or greater'),
});

export const editAdminEventSchema = z.object(baseEventFields);

export const addSeatsFormSchema = z.object({
  seats: z.coerce
    .number({ invalid_type_error: 'Enter a valid number of seats' })
    .int('Seats must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});

export type CreateAdminEventValues = z.infer<typeof createAdminEventSchema>;
export type EditAdminEventValues = z.infer<typeof editAdminEventSchema>;
export type AddSeatsFormValues = z.infer<typeof addSeatsFormSchema>;
