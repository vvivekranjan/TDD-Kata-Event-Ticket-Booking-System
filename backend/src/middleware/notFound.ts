import { NextFunction, Request, Response } from 'express';
import { NotFoundError } from '../shared/errors/AppError';

/** Forwards unmatched routes to the central error handler as 404. */
export function notFound(_req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError('Route not found', 'ROUTE_NOT_FOUND'));
}
