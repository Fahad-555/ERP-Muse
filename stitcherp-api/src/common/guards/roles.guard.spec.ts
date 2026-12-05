import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ExecutionContext } from '@nestjs/common';
import { Roles } from '../decorators/roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

class TestController {
  @Roles('APPROVER')
  approve() {}

  @Roles('MERCHANDISER')
  create() {}

  plain() {}
}

function contextFor(user: { role: string } | undefined, handler: () => void): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());
  const ctrl = new TestController();

  it('allows ADMIN for any @Roles(...) — ADMIN can do everything', () => {
    expect(guard.canActivate(contextFor({ role: 'ADMIN' }, ctrl.approve))).toBe(true);
    expect(guard.canActivate(contextFor({ role: 'ADMIN' }, ctrl.create))).toBe(true);
  });

  it('allows a role listed in @Roles(...)', () => {
    expect(guard.canActivate(contextFor({ role: 'APPROVER' }, ctrl.approve))).toBe(true);
    expect(guard.canActivate(contextFor({ role: 'MERCHANDISER' }, ctrl.create))).toBe(true);
  });

  it('denies a role NOT listed in @Roles(...)', () => {
    expect(() =>
      guard.canActivate(contextFor({ role: 'MERCHANDISER' }, ctrl.approve)),
    ).toThrow(ForbiddenException);
    expect(() =>
      guard.canActivate(contextFor({ role: 'USER' }, ctrl.create)),
    ).toThrow(ForbiddenException);
  });

  it('denies anonymous requests on a role-guarded route', () => {
    expect(() => guard.canActivate(contextFor(undefined, ctrl.approve))).toThrow(
      ForbiddenException,
    );
  });

  it('allows any request when no @Roles(...) metadata is set', () => {
    expect(guard.canActivate(contextFor({ role: 'USER' }, ctrl.plain))).toBe(true);
    expect(guard.canActivate(contextFor(undefined, ctrl.plain))).toBe(true);
  });
});
