import 'dotenv/config';
import { SignOptions } from 'jsonwebtoken';
import { createApp } from './app';
import { parseEnv } from './config/env';
import { createPrismaClient } from './lib/prisma';

const env = parseEnv(process.env);
const prisma = createPrismaClient(env.DATABASE_URL);

const app = createApp({
  frontendUrl: env.FRONTEND_URL,
  prisma,
  jwtSecret: env.JWT_SECRET,
  jwtExpiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
});

app.listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});
