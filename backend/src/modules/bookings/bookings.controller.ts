import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../../shared/errors/AppError';
import { BookEventInput } from './bookings.schemas';
import { BookingsService } from './bookings.service';

function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user.id;
}

/** HTTP controller for booking endpoints. */
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const { tickets } = req.body as BookEventInput;
      const booking = await this.bookingsService.book(userId, String(req.params.id), tickets);
      res.status(201).json(booking);
    } catch (err) {
      next(err);
    }
  };

  listMine = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const bookings = await this.bookingsService.listForUser(userId);
      res.status(200).json(bookings);
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthenticatedUserId(req);
      const booking = await this.bookingsService.cancel(userId, String(req.params.id));
      res.status(200).json(booking);
    } catch (err) {
      next(err);
    }
  };
}
