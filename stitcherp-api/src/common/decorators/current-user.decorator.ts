import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/** Returns req.user (set by the JWT auth guard). Minimal placeholder until
 *  the auth track lands its JwtStrategy; the shape is { id, email, role }. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const req = ctx.switchToHttp().getRequest();
    return req.user as
      | { id?: number; email?: string; role?: string }
      | undefined;
  },
);
