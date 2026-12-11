import cors from 'cors';
import express, { Express } from 'express';
import helmet from 'helmet';

export interface AppDeps {
  frontendUrl: string;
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

  return app;
}
