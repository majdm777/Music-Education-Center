import {
  BadRequestException,
  ConflictException,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Algorithm, hash } from '@node-rs/argon2';
import { Language, type AdminUser } from '@prisma/client';
import { authenticator } from 'otplib';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { MAX_FAILED_LOGIN_ATTEMPTS, AuthService } from './auth.service';
import { JWT_AUDIENCE, JWT_ISSUER, SESSION_PURPOSE, TWO_FACTOR_PURPOSE } from './session';
import { createTotpSecret, encryptTotpSecret } from './two-factor';

const PASSWORD = 'correct horse battery staple';
// Stable 32-byte key for the AES-GCM tests; production reads TOTP_ENCRYPTION_KEY.
const ENCRYPTION_KEY = Buffer.alloc(32, 7);
const JWT_OPTIONS = {
  secret: 'test-secret-that-is-at-least-32-characters',
  signOptions: {
    expiresIn: 30 * 60,
    algorithm: 'HS256' as const,
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  },
  verifyOptions: {
    algorithms: ['HS256' as const],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  },
};

interface FindArgs {
  where: { id?: string; email?: string };
}

interface UpdateArgs {
  where: { id: string };
  data: Partial<AdminUser>;
}

function createAdmin(overrides: Partial<AdminUser> = {}): AdminUser {
  const now = new Date('2026-12-07T10:00:00Z');
  return {
    id: 'admin_1',
    email: 'admin@example.com',
    name: 'Center Admin',
    passwordHash: '',
    language: Language.AR,
    totpSecretEncrypted: null,
    twoFactorEnabled: false,
    recoveryCodeHashes: [],
    failedLoginAttempts: 0,
    lockedUntil: null,
    tokenVersion: 0,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function expectSetSize(values: string[]): number {
  return new Set(values).size;
}

/** A six-digit value that is not the current code for this secret. */
function wrongTotp(secret: string): string {
  return authenticator.generate(secret) === '000000' ? '111111' : '000000';
}

function createPrisma(initial: AdminUser) {
  let stored = { ...initial };

  const prisma = {
    adminUser: {
      findUnique: vi.fn(async ({ where }: FindArgs) => {
        const matches = where.id ? stored.id === where.id : stored.email === where.email;
        return matches ? { ...stored } : null;
      }),
      update: vi.fn(async ({ data }: UpdateArgs) => {
        stored = { ...stored, ...data, updatedAt: new Date() };
        return { ...stored };
      }),
    },
  };

  return { prisma, current: () => stored };
}

describe('AuthService.login', () => {
  let passwordHash: string;
  let jwt: JwtService;

  beforeAll(async () => {
    passwordHash = await hash(PASSWORD, { algorithm: Algorithm.Argon2id });
  });

  beforeEach(() => {
    jwt = new JwtService(JWT_OPTIONS);
  });

  function serviceFor(admin: AdminUser) {
    const { prisma, current } = createPrisma(admin);
    const service = new AuthService(prisma as unknown as PrismaService, jwt, ENCRYPTION_KEY);
    return { service, current, prisma };
  }

  it('returns a session for the right password and clears failures', async () => {
    const admin = createAdmin({ passwordHash, failedLoginAttempts: 3 });
    const { service, current, prisma } = serviceFor(admin);

    const result = await service.login('ADMIN@example.com ', PASSWORD);

    expect(result.status).toBe('authenticated');
    if (result.status !== 'authenticated') {
      throw new Error('expected an authenticated login');
    }
    expect(result.admin).toMatchObject({ id: admin.id, email: admin.email });
    expect(result.admin).not.toHaveProperty('passwordHash');
    expect(prisma.adminUser.findUnique).toHaveBeenCalledWith({
      where: { email: 'admin@example.com' },
    });
    expect(current()).toMatchObject({ failedLoginAttempts: 0, lockedUntil: null });
    expect(current().lastLoginAt).toBeInstanceOf(Date);

    const payload = await jwt.verifyAsync<{ purpose: string; sub: string; tv: number }>(
      result.token,
    );
    expect(payload).toMatchObject({ purpose: SESSION_PURPOSE, sub: admin.id, tv: 0 });
  });

  it('rejects an unknown email without revealing that the account is missing', async () => {
    const { service, prisma } = serviceFor(createAdmin({ passwordHash }));

    await expect(service.login('missing@example.com', PASSWORD)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(prisma.adminUser.update).not.toHaveBeenCalled();
  });

  it('rejects a wrong password and counts the failure', async () => {
    const { service, current } = serviceFor(createAdmin({ passwordHash }));

    await expect(service.login('admin@example.com', 'wrong password')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(current()).toMatchObject({ failedLoginAttempts: 1, lockedUntil: null });
  });

  it('locks the account on the fifth failure', async () => {
    const admin = createAdmin({
      passwordHash,
      failedLoginAttempts: MAX_FAILED_LOGIN_ATTEMPTS - 1,
    });
    const { service, current } = serviceFor(admin);

    const error: unknown = await service
      .login('admin@example.com', 'wrong password')
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    expect(current().failedLoginAttempts).toBe(MAX_FAILED_LOGIN_ATTEMPTS);
    expect(current().lockedUntil?.getTime()).toBeGreaterThan(Date.now());
  });

  it('refuses a locked account even with the right password', async () => {
    const admin = createAdmin({
      passwordHash,
      failedLoginAttempts: MAX_FAILED_LOGIN_ATTEMPTS,
      lockedUntil: new Date(Date.now() + 60_000),
    });
    const { service, current } = serviceFor(admin);

    const error: unknown = await service
      .login('admin@example.com', PASSWORD)
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    // The failure counter is not advanced while the lock is active.
    expect(current().failedLoginAttempts).toBe(MAX_FAILED_LOGIN_ATTEMPTS);
  });

  it('starts a fresh count after the lock expires', async () => {
    const admin = createAdmin({
      passwordHash,
      failedLoginAttempts: MAX_FAILED_LOGIN_ATTEMPTS,
      lockedUntil: new Date(Date.now() - 60_000),
    });
    const { service, current } = serviceFor(admin);

    await expect(service.login('admin@example.com', 'wrong password')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(current()).toMatchObject({ failedLoginAttempts: 1, lockedUntil: null });
  });

  it('returns a challenge instead of a session when 2FA is enabled', async () => {
    const { service, current } = serviceFor(
      createAdmin({ passwordHash, twoFactorEnabled: true, failedLoginAttempts: 2 }),
    );

    const result = await service.login('admin@example.com', PASSWORD);

    expect(result.status).toBe('two_factor_required');
    if (result.status !== 'two_factor_required') {
      throw new Error('expected a 2FA challenge');
    }
    const payload = await jwt.verifyAsync<{ purpose: string }>(result.challengeToken);
    expect(payload.purpose).toBe(TWO_FACTOR_PURPOSE);
    // The counter survives the password step so a bad second factor counts.
    expect(current().failedLoginAttempts).toBe(2);
  });
});

describe('AuthService.authenticateToken', () => {
  let jwt: JwtService;
  let admin: AdminUser;

  beforeAll(async () => {
    const passwordHash = await hash(PASSWORD, { algorithm: Algorithm.Argon2id });
    admin = createAdmin({ passwordHash, tokenVersion: 3 });
  });

  beforeEach(() => {
    jwt = new JwtService(JWT_OPTIONS);
  });

  function serviceFor(user: AdminUser | null) {
    const prisma = {
      adminUser: {
        findUnique: vi.fn(async () => user),
        update: vi.fn(),
      },
    };
    return new AuthService(prisma as unknown as PrismaService, jwt, ENCRYPTION_KEY);
  }

  it('accepts a session token and reports that a fresh one needs no renewal', async () => {
    const service = serviceFor(admin);
    const token = await service.signSession(admin);

    const result = await service.authenticateToken(token, Date.now());

    expect(result.user.id).toBe(admin.id);
    expect(result.renew).toBe(false);
  });

  it('asks for renewal when the token is close to expiry', async () => {
    const service = serviceFor(admin);
    const token = await jwt.signAsync(
      { sub: admin.id, tv: admin.tokenVersion, purpose: SESSION_PURPOSE },
      { expiresIn: 4 * 60 },
    );

    const result = await service.authenticateToken(token, Date.now());

    expect(result.renew).toBe(true);
  });

  it('rejects an expired token', async () => {
    const service = serviceFor(admin);
    const token = await jwt.signAsync(
      { sub: admin.id, tv: admin.tokenVersion, purpose: SESSION_PURPOSE },
      { expiresIn: -1 },
    );

    await expect(service.authenticateToken(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token signed with the wrong audience', async () => {
    const service = serviceFor(admin);
    const otherJwt = new JwtService({
      ...JWT_OPTIONS,
      signOptions: { ...JWT_OPTIONS.signOptions, audience: 'someone-else' },
    });
    const token = await otherJwt.signAsync({
      sub: admin.id,
      tv: admin.tokenVersion,
      purpose: SESSION_PURPOSE,
    });

    await expect(service.authenticateToken(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a 2FA challenge in place of a session', async () => {
    const service = serviceFor(admin);
    const token = await service.signChallenge(admin);

    await expect(service.authenticateToken(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token after the account token version changes', async () => {
    const stale = await serviceFor(admin).signSession(admin);
    const revoked = await serviceFor({ ...admin, tokenVersion: admin.tokenVersion + 1 });

    await expect(revoked.authenticateToken(stale)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a token for a deleted account', async () => {
    const token = await serviceFor(admin).signSession(admin);

    await expect(serviceFor(null).authenticateToken(token)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});

describe('AuthService two-factor', () => {
  let passwordHash: string;
  let jwt: JwtService;

  beforeAll(async () => {
    passwordHash = await hash(PASSWORD, { algorithm: Algorithm.Argon2id });
  });

  beforeEach(() => {
    jwt = new JwtService(JWT_OPTIONS);
  });

  function serviceFor(admin: AdminUser = createAdmin({ passwordHash })) {
    const context = createPrisma(admin);
    const service = new AuthService(
      context.prisma as unknown as PrismaService,
      jwt,
      ENCRYPTION_KEY,
    );
    return { service, ...context };
  }

  async function enabledAccount() {
    const context = serviceFor();
    const setup = await context.service.startTwoFactorSetup(context.current());
    const enabled = await context.service.enableTwoFactor(
      context.current(),
      authenticator.generate(setup.secret),
    );
    return { ...context, secret: setup.secret, recoveryCodes: enabled.recoveryCodes };
  }

  it('stores an encrypted pending secret and returns the enrolment URI', async () => {
    const { service, current } = serviceFor();

    const result = await service.startTwoFactorSetup(current());

    expect(result.secret).toMatch(/^[A-Z2-7]+$/);
    expect(result.otpauthUrl).toContain('otpauth://totp/');
    expect(current().totpSecretEncrypted).toBeTruthy();
    expect(current().totpSecretEncrypted).not.toBe(result.secret);
    expect(current().twoFactorEnabled).toBe(false);
  });

  it('refuses to restart setup once 2FA is enabled', async () => {
    const { service } = await enabledAccount();

    await expect(
      service.startTwoFactorSetup(createAdmin({ twoFactorEnabled: true })),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('enables 2FA and stores only hashes of the recovery codes', async () => {
    const { current, recoveryCodes } = await enabledAccount();

    expect(recoveryCodes).toHaveLength(10);
    expect(expectSetSize(recoveryCodes)).toBe(10);
    expect(current().twoFactorEnabled).toBe(true);
    expect(current().recoveryCodeHashes).toHaveLength(10);
    for (const code of recoveryCodes) {
      expect(current().recoveryCodeHashes).not.toContain(code);
    }
  });

  it('rejects a wrong code while enabling and leaves 2FA off', async () => {
    const { service, current } = serviceFor();
    const setup = await service.startTwoFactorSetup(current());

    await expect(
      service.enableTwoFactor(current(), wrongTotp(setup.secret)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(current().twoFactorEnabled).toBe(false);
  });

  it('asks the admin to restart when there is no pending secret', async () => {
    const { service, current } = serviceFor();

    await expect(service.enableTwoFactor(current(), '123456')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('completes the second step with a current code', async () => {
    const { service, secret } = await enabledAccount();
    const login = await service.login('admin@example.com', PASSWORD);
    if (login.status !== 'two_factor_required') {
      throw new Error('expected a 2FA challenge');
    }

    const result = await service.completeTwoFactor(
      login.challengeToken,
      authenticator.generate(secret),
    );

    expect(result.admin.email).toBe('admin@example.com');
    const payload = await jwt.verifyAsync<{ purpose: string }>(result.token);
    expect(payload.purpose).toBe(SESSION_PURPOSE);
  });

  it('counts a wrong second factor and locks on the last try', async () => {
    const secret = createTotpSecret();
    const admin = createAdmin({
      passwordHash,
      twoFactorEnabled: true,
      totpSecretEncrypted: encryptTotpSecret(secret, ENCRYPTION_KEY),
      failedLoginAttempts: MAX_FAILED_LOGIN_ATTEMPTS - 1,
    });
    const { service, current } = serviceFor(admin);
    const login = await service.login('admin@example.com', PASSWORD);
    if (login.status !== 'two_factor_required') {
      throw new Error('expected a 2FA challenge');
    }

    const error: unknown = await service
      .completeTwoFactor(login.challengeToken, wrongTotp(secret))
      .catch((cause: unknown) => cause);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    expect(current().lockedUntil?.getTime()).toBeGreaterThan(Date.now());
  });

  it('rejects a challenge after the account token version changes', async () => {
    const { service, secret } = await enabledAccount();
    const login = await service.login('admin@example.com', PASSWORD);
    if (login.status !== 'two_factor_required') {
      throw new Error('expected a 2FA challenge');
    }

    const revoked = serviceFor({
      ...createAdmin({ passwordHash }),
      totpSecretEncrypted: encryptTotpSecret(secret, ENCRYPTION_KEY),
      twoFactorEnabled: true,
      tokenVersion: 1,
    });

    await expect(
      revoked.service.completeTwoFactor(login.challengeToken, authenticator.generate(secret)),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('uses a recovery code once and reports how many remain', async () => {
    const { service, current, recoveryCodes } = await enabledAccount();
    const code = recoveryCodes[0] ?? '';
    const login = await service.login('admin@example.com', PASSWORD);
    if (login.status !== 'two_factor_required') {
      throw new Error('expected a 2FA challenge');
    }

    const first = await service.completeRecovery(login.challengeToken, code);

    expect(first.remainingRecoveryCodes).toBe(9);
    expect(current().recoveryCodeHashes).toHaveLength(9);

    const secondLogin = await service.login('admin@example.com', PASSWORD);
    if (secondLogin.status !== 'two_factor_required') {
      throw new Error('expected a 2FA challenge');
    }
    await expect(service.completeRecovery(secondLogin.challengeToken, code)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects a recovery attempt when no codes are stored', async () => {
    const secret = createTotpSecret();
    const { service } = serviceFor(
      createAdmin({
        passwordHash,
        twoFactorEnabled: true,
        totpSecretEncrypted: encryptTotpSecret(secret, ENCRYPTION_KEY),
        recoveryCodeHashes: [],
      }),
    );
    const login = await service.login('admin@example.com', PASSWORD);
    if (login.status !== 'two_factor_required') {
      throw new Error('expected a 2FA challenge');
    }

    await expect(
      service.completeRecovery(login.challengeToken, 'ABCDE-FGHJK'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('disables 2FA only after the password is re-checked', async () => {
    const { service, current } = await enabledAccount();

    await expect(service.disableTwoFactor(current().id, 'wrong password')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );

    const admin = await service.disableTwoFactor(current().id, PASSWORD);

    expect(admin.twoFactorEnabled).toBe(false);
    expect(current().totpSecretEncrypted).toBeNull();
    expect(current().recoveryCodeHashes).toEqual([]);
  });
});
