import { NextFunction, Request, RequestHandler, Response } from 'express';

/** Wraps an async Express handler so rejected promises forward to the error handler. */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
