import { SetMetadata } from '@nestjs/common';
import type { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
/** Roles allowed to write master data and run approvals. */
export const WRITE_ROLES: Role[] = ['ADMIN', 'MANAGER'];
