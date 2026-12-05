import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import type { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import type { LoginDto, RegisterDto, VerifyEmailDto } from './dto/auth.dto.js';

const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const BCRYPT_ROUNDS = 10;

export type AuthUserView = {
  id: number;
  name: string;
  email: string;
  role: Role;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  /**
   * Register a new account. The account stays unverified (isVerified=false)
   * until the email link is confirmed. The verification token is NEVER
   * returned in the response — for local dev it is logged to the console;
   * real email sending is stubbed (to be wired to the mail provider).
   */
  async register(dto: RegisterDto): Promise<{ message: string }> {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + VERIFICATION_TTL_MS);

    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          passwordHash,
          role: dto.role ?? 'USER',
          isVerified: false,
          isActive: true,
        },
      });
      await tx.emailVerification.create({
        data: { userId: user.id, token, expiresAt },
      });
    });

    // Local-dev only: real email delivery is stubbed, so print the link.
    // NEVER include the token in any API response.
    console.log(
      `[auth] Email verification link (dev only): http://localhost:5173/verify-email?token=${token}`,
    );
    return {
      message:
        'Registration successful. Please verify your email to activate your account.',
    };
  }

  /** Confirm an email verification token: unknown/expired/used tokens fail. */
  async verifyEmail(dto: VerifyEmailDto): Promise<{ message: string }> {
    const verification = await this.prisma.emailVerification.findUnique({
      where: { token: dto.token },
      include: { user: true },
    });
    if (!verification) {
      throw new BadRequestException('Invalid verification token');
    }
    if (verification.verifiedAt) {
      throw new BadRequestException('Verification token already used');
    }
    if (verification.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Verification token has expired');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: verification.userId },
        data: { isVerified: true },
      });
      await tx.emailVerification.update({
        where: { id: verification.id },
        data: { verifiedAt: new Date() },
      });
    });
    return { message: 'Email verified. Your account is now active.' };
  }

  /** Sign in. Unverified or inactive accounts are rejected. */
  async login(dto: LoginDto): Promise<{ accessToken: string; user: AuthUserView }> {
    const user = await this.users.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const passwordOk = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordOk) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isVerified) {
      throw new ForbiddenException(
        'Email not verified. Please verify your email before signing in.',
      );
    }
    if (!user.isActive) {
      throw new ForbiddenException('Account is inactive. Contact an administrator.');
    }

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    return {
      accessToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }
}
