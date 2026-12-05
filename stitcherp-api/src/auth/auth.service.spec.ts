import { BadRequestException, ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service.js';
import { JwtStrategy } from './jwt.strategy.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';

describe('AuthService', () => {
  let service: AuthService;

  const prismaMock = {
    user: { create: vi.fn(), update: vi.fn() },
    emailVerification: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(async (cb: (tx: unknown) => unknown) => cb(prismaMock)),
  };
  const usersMock = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    markVerified: vi.fn(),
  };
  const jwtMock = { signAsync: vi.fn(async () => 'test-jwt-token') };

  const plainPassword = 'correct-horse-battery';
  let passwordHash: string;

  beforeEach(async () => {
    vi.clearAllMocks();
    passwordHash = await bcrypt.hash(plainPassword, 10);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: UsersService, useValue: usersMock },
        { provide: JwtService, useValue: jwtMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  const verifiedActiveUser = (overrides: Record<string, unknown> = {}) => ({
    id: 1,
    name: 'Test User',
    email: 'test@stitcherp.local',
    passwordHash,
    role: 'USER' as const,
    isVerified: true,
    isActive: true,
    employeeId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });

  describe('register', () => {
    it('hashes the password, creates an unverified user + 24h token, and never returns the token', async () => {
      usersMock.findByEmail.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({ id: 7 });
      prismaMock.emailVerification.create.mockResolvedValue({ id: 1 });

      const result = await service.register({
        name: 'New User',
        email: 'new@stitcherp.local',
        password: plainPassword,
        role: 'MERCHANDISER',
      });

      expect(Object.keys(result)).toEqual(['message']);
      expect(result.message).toMatch(/verify your email/i);

      const created = prismaMock.user.create.mock.calls[0][0].data;
      expect(created.email).toBe('new@stitcherp.local');
      expect(created.isVerified).toBe(false);
      expect(created.passwordHash).not.toBe(plainPassword);
      expect(await bcrypt.compare(plainPassword, created.passwordHash)).toBe(true);

      const verification = prismaMock.emailVerification.create.mock.calls[0][0].data;
      expect(verification.userId).toBe(7);
      expect(typeof verification.token).toBe('string');
      expect(verification.token.length).toBeGreaterThanOrEqual(32);
      const ttlHours =
        (verification.expiresAt.getTime() - Date.now()) / (60 * 60 * 1000);
      expect(ttlHours).toBeGreaterThan(23);
      expect(ttlHours).toBeLessThanOrEqual(24);
    });

    it('rejects an email that already has an account', async () => {
      usersMock.findByEmail.mockResolvedValue(verifiedActiveUser());
      await expect(
        service.register({ name: 'Dup', email: 'test@stitcherp.local', password: plainPassword }),
      ).rejects.toThrow(ConflictException);
      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });
  });

  describe('verifyEmail', () => {
    const validVerification = (overrides: Record<string, unknown> = {}) => ({
      id: 1,
      userId: 1,
      token: 'valid-token',
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      verifiedAt: null,
      createdAt: new Date(),
      user: verifiedActiveUser(),
      ...overrides,
    });

    it('accepts a valid token and marks the user verified', async () => {
      prismaMock.emailVerification.findUnique.mockResolvedValue(validVerification());

      const result = await service.verifyEmail({ token: 'valid-token' });

      expect(result.message).toMatch(/verified/i);
      expect(prismaMock.user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { isVerified: true },
      });
      const verUpdate = prismaMock.emailVerification.update.mock.calls[0][0];
      expect(verUpdate.where).toEqual({ id: 1 });
      expect(verUpdate.data.verifiedAt).toBeInstanceOf(Date);
    });

    it('rejects an unknown token', async () => {
      prismaMock.emailVerification.findUnique.mockResolvedValue(null);
      await expect(service.verifyEmail({ token: 'nope' })).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('rejects an expired token', async () => {
      prismaMock.emailVerification.findUnique.mockResolvedValue(
        validVerification({ expiresAt: new Date(Date.now() - 1000) }),
      );
      await expect(service.verifyEmail({ token: 'valid-token' })).rejects.toThrow(
        /expired/i,
      );
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });

    it('rejects an already-used token', async () => {
      prismaMock.emailVerification.findUnique.mockResolvedValue(
        validVerification({ verifiedAt: new Date() }),
      );
      await expect(service.verifyEmail({ token: 'valid-token' })).rejects.toThrow(
        /already used/i,
      );
      expect(prismaMock.user.update).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns an access token and a safe user view on valid credentials', async () => {
      usersMock.findByEmail.mockResolvedValue(verifiedActiveUser());

      const result = await service.login({ email: 'test@stitcherp.local', password: plainPassword });

      expect(result.accessToken).toBe('test-jwt-token');
      expect(result.user).toEqual({
        id: 1,
        name: 'Test User',
        email: 'test@stitcherp.local',
        role: 'USER',
      });
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(jwtMock.signAsync).toHaveBeenCalledWith({
        sub: 1,
        email: 'test@stitcherp.local',
        role: 'USER',
      });
    });

    it('rejects a wrong password', async () => {
      usersMock.findByEmail.mockResolvedValue(verifiedActiveUser());
      await expect(
        service.login({ email: 'test@stitcherp.local', password: 'wrong-password' }),
      ).rejects.toThrow(UnauthorizedException);
      expect(jwtMock.signAsync).not.toHaveBeenCalled();
    });

    it('rejects an unknown email', async () => {
      usersMock.findByEmail.mockResolvedValue(null);
      await expect(
        service.login({ email: 'ghost@stitcherp.local', password: plainPassword }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects an unverified account', async () => {
      usersMock.findByEmail.mockResolvedValue(verifiedActiveUser({ isVerified: false }));
      await expect(
        service.login({ email: 'test@stitcherp.local', password: plainPassword }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rejects an inactive account', async () => {
      usersMock.findByEmail.mockResolvedValue(verifiedActiveUser({ isActive: false }));
      await expect(
        service.login({ email: 'test@stitcherp.local', password: plainPassword }),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});

describe('JwtStrategy', () => {
  it('maps the JWT payload to req.user as { id, email, role }', () => {
    const strategy = new JwtStrategy({
      getOrThrow: () => 'test-secret',
    } as never);
    expect(
      strategy.validate({ sub: 42, email: 'a@stitcherp.local', role: 'ADMIN' }),
    ).toEqual({ id: 42, email: 'a@stitcherp.local', role: 'ADMIN' });
  });
});
