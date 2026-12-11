import { PrismaClient, Role, User } from '@prisma/client';
import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { ConflictError, UnauthorizedError } from '../../shared/errors/AppError';
import { LoginInput, RegisterInput } from './auth.schemas';

const BCRYPT_SALT_ROUNDS = 10;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/** Handles user registration, login, and JWT issuance. */
export class AuthService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly jwtSecret: string,
    private readonly jwtExpiresIn: SignOptions['expiresIn'],
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });

    if (existing) {
      throw new ConflictError('Email is already registered', 'EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        passwordHash,
        role: 'USER',
      },
    });

    return {
      token: this.signToken(user),
      user: this.toPublicUser(user),
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    const passwordMatches = user ? await bcrypt.compare(input.password, user.passwordHash) : false;

    if (!user || !passwordMatches) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    return {
      token: this.signToken(user),
      user: this.toPublicUser(user),
    };
  }

  private signToken(user: Pick<User, 'id' | 'role'>): string {
    return jwt.sign({ sub: user.id, role: user.role }, this.jwtSecret, {
      expiresIn: this.jwtExpiresIn,
    });
  }

  private toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
