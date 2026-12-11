import { RequestHandler, Router } from 'express';
import { validate } from '../../middleware/validate';
import { BookingsController } from './bookings.controller';
import { bookEventSchema } from './bookings.schemas';

/** Builds the booking routes mounted under /api. */
export function createBookingsRouter(
  controller: BookingsController,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();

  router.post('/events/:id/book', authMiddleware, validate(bookEventSchema), controller.book);
  router.get('/bookings/me', authMiddleware, controller.listMine);
  router.post('/bookings/:id/cancel', authMiddleware, controller.cancel);

  return router;
}
