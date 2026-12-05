import { Injectable } from '@nestjs/common';
import type { Role, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

export type CreateUserInput = {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  employeeId?: number;
};

/** Thin data-access layer for st_users. Hashing and tokens live in AuthService. */
@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: number): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  create(data: CreateUserInput): Promise<User> {
    return this.prisma.user.create({ data });
  }

  /** Mark the account verified (email link confirmed). */
  markVerified(id: number): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: { isVerified: true },
    });
  }
}
