import { NextFunction, Request, Response } from 'express';
import { ZodType } from 'zod';
import { ValidationError } from '../shared/errors/AppError';

/** Validates req.body or req.query against a Zod schema and stores the parsed result. */
export function validate<T>(schema: ZodType<T>, source: 'body' | 'query' = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const raw = source === 'query' ? req.query : req.body;
    const result = schema.safeParse(raw);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      next(new ValidationError('Invalid request data', details));
      return;
    }

    if (source === 'query') {
      req.validatedQuery = result.data;
    } else {
      req.body = result.data;
    }
    next();
  };
}
