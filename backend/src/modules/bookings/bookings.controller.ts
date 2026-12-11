import { Request, Response } from 'express';
import { asyncHandler } from '../../middleware/asyncHandler';
import { getAuthenticatedUserId } from '../../middleware/authenticate';
import { BookEventInput } from './bookings.schemas';
import { BookingsService } from './bookings.service';

/** HTTP controller for booking endpoints. */
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  book = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const { tickets } = req.body as BookEventInput;
    const booking = await this.bookingsService.book(userId, String(req.params.id), tickets);
    res.status(201).json(booking);
  });

  listMine = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const bookings = await this.bookingsService.listForUser(userId);
    res.status(200).json(bookings);
  });

  cancel = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const userId = getAuthenticatedUserId(req);
    const booking = await this.bookingsService.cancel(userId, String(req.params.id));
    res.status(200).json(booking);
  });
}
