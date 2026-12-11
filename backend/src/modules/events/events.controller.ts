import { NextFunction, Request, Response } from 'express';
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

  listUpcoming = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.eventsService.listUpcoming();
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const events = await this.eventsService.search(req.validatedQuery as SearchEventsQuery);
      res.status(200).json(events);
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventsService.create(req.body as CreateEventInput);
      res.status(201).json(event);
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const event = await this.eventsService.update(
        String(req.params.id),
        req.body as UpdateEventInput,
      );
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.eventsService.remove(String(req.params.id));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { seats } = req.body as AddSeatsInput;
      const event = await this.eventsService.addSeats(String(req.params.id), seats);
      res.status(200).json(event);
    } catch (err) {
      next(err);
    }
  };
}
