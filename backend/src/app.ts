import { PrismaClient } from '@prisma/client';
import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { SignOptions } from 'jsonwebtoken';
import { authenticate } from './middleware/authenticate';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { AuthController } from './modules/auth/auth.controller';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';
import { BookingsController } from './modules/bookings/bookings.controller';
import { createBookingsRouter } from './modules/bookings/bookings.routes';
import { BookingsService } from './modules/bookings/bookings.service';
import { EventsController } from './modules/events/events.controller';
import { createEventsRouter } from './modules/events/events.routes';
import { EventsService } from './modules/events/events.service';

export interface AppDeps {
  frontendUrl: string;
  prisma: PrismaClient;
  jwtSecret: string;
  jwtExpiresIn: SignOptions['expiresIn'];
}

/** Builds and configures the Express application without starting the HTTP listener. */
export function createApp(deps: AppDeps): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: [deps.frontendUrl] }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const authMiddleware = authenticate(deps.jwtSecret);

  const authService = new AuthService(deps.prisma, deps.jwtSecret, deps.jwtExpiresIn);
  const authController = new AuthController(authService);
  app.use('/api/auth', createAuthRouter(authController));

  const eventsService = new EventsService(deps.prisma);
  const eventsController = new EventsController(eventsService);
  app.use('/api/events', createEventsRouter(eventsController, authMiddleware));

  const bookingsService = new BookingsService(deps.prisma);
  const bookingsController = new BookingsController(bookingsService);
  app.use('/api', createBookingsRouter(bookingsController, authMiddleware));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
