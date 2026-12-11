import { Router } from 'express';
import { validate } from '../../middleware/validate';
import { AuthController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.schemas';

/** Builds the /api/auth router. */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();

  router.post('/register', validate(registerSchema), controller.register);
  router.post('/login', validate(loginSchema), controller.login);

  return router;
}
