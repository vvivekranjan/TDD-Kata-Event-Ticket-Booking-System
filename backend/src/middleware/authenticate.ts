import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { UnauthorizedError } from '../shared/errors/AppError';

const tokenPayloadSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(['USER', 'ADMIN']),
});

/** Verifies the Bearer JWT and attaches { id, role } onto req.user. */
export function authenticate(jwtSecret: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();

    try {
      const decoded = jwt.verify(token, jwtSecret);
      const parsed = tokenPayloadSchema.safeParse(decoded);
      if (!parsed.success) {
        next(new UnauthorizedError('Invalid or expired token'));
        return;
      }

      req.user = {
        id: parsed.data.sub,
        role: parsed.data.role,
      };
      next();
    } catch {
      next(new UnauthorizedError('Invalid or expired token'));
    }
  };
}

/** Extracts the authenticated user's id from req or throws UnauthorizedError. */
export function getAuthenticatedUserId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  return req.user.id;
}
