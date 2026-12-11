import { RequestHandler, Router } from 'express';
import { requireRole } from '../../middleware/requireRole';
import { validate } from '../../middleware/validate';
import { EventsController } from './events.controller';
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './events.schemas';

/** Builds the /api/events router (all routes require authentication). */
export function createEventsRouter(
  controller: EventsController,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get('/', controller.listUpcoming);
  router.get('/search', validate(searchEventsQuerySchema, 'query'), controller.search);
  router.post('/', requireRole('ADMIN'), validate(createEventSchema), controller.create);
  router.put('/:id', requireRole('ADMIN'), validate(updateEventSchema), controller.update);
  router.delete('/:id', requireRole('ADMIN'), controller.remove);
  router.post(
    '/:id/add-seats',
    requireRole('ADMIN'),
    validate(addSeatsSchema),
    controller.addSeats,
  );

  return router;
}
