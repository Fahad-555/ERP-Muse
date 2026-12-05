import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Real JWT guard (auth track). Validates the Bearer token via JwtStrategy
 * (src/auth/jwt.strategy.ts) and puts its payload on req.user as
 * { id, email, role }. Replaces the Track B placeholder.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
