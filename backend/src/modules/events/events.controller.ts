import { Request, Response } from 'express';
import { asyncHandler } from '../../middleware/asyncHandler';
import {
  AddSeatsInput,
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from './events.schemas';
import { EventsService } from './events.service';

/** HTTP controller for event endpoints. */
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  listUpcoming = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventsService.listUpcoming();
    res.status(200).json(events);
  });

  search = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const events = await this.eventsService.search(req.validatedQuery as SearchEventsQuery);
    res.status(200).json(events);
  });

  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventsService.create(req.body as CreateEventInput);
    res.status(201).json(event);
  });

  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventsService.update(
      String(req.params.id),
      req.body as UpdateEventInput,
    );
    res.status(200).json(event);
  });

  remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await this.eventsService.remove(String(req.params.id));
    res.status(204).send();
  });

  addSeats = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { seats } = req.body as AddSeatsInput;
    const event = await this.eventsService.addSeats(String(req.params.id), seats);
    res.status(200).json(event);
  });
}
