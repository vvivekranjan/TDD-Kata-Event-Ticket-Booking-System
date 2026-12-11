import { Request, Response } from 'express';
import { asyncHandler } from '../../middleware/asyncHandler';
import { LoginInput, RegisterInput } from './auth.schemas';
import { AuthService } from './auth.service';

/** HTTP controller for authentication endpoints. */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body as RegisterInput);
    res.status(201).json(result);
  });

  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.login(req.body as LoginInput);
    res.status(200).json(result);
  });
}
