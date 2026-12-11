import { z } from 'zod';

export const bookEventSchema = z.object({
  tickets: z.number().int().min(1),
});

export type BookEventInput = z.infer<typeof bookEventSchema>;

/** Computes total booking price in integer minor units (cents). */
export function calculateTotalPriceCents(unitPriceCents: number, tickets: number): number {
  return unitPriceCents * tickets;
}
