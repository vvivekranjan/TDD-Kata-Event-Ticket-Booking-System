import { PrismaClient } from '@prisma/client';
import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';
import { SignOptions } from 'jsonwebtoken';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { AuthController } from './modules/auth/auth.controller';
import { createAuthRouter } from './modules/auth/auth.routes';
import { AuthService } from './modules/auth/auth.service';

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

  const authService = new AuthService(deps.prisma, deps.jwtSecret, deps.jwtExpiresIn);
  const authController = new AuthController(authService);
  app.use('/api/auth', createAuthRouter(authController));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
