import { NextFunction, Request, Response } from 'express';
import { AppError } from '../shared/errors/AppError';

interface HttpBodyParserError extends Error {
  status?: number;
  type?: string;
}

function hasStatusOrType(err: unknown): err is HttpBodyParserError {
  return err instanceof Error && ('status' in err || 'type' in err);
}

/** Central Express error handler mapping typed errors to consistent JSON payloads. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (hasStatusOrType(err)) {
    if (err.type === 'entity.too.large' || err.status === 413) {
      res.status(413).json({
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: 'Request payload too large',
        },
      });
      return;
    }

    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: {
          code: 'INVALID_JSON',
          message: 'Malformed JSON body',
        },
      });
      return;
    }
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}
