import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { Algorithm, hash } from '@node-rs/argon2';
import { Language } from '@prisma/client';
import cookieParser from 'cookie-parser';
import { authenticator } from 'otplib';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../src/app.module';
import { SESSION_COOKIE, SESSION_PURPOSE, TWO_FACTOR_PURPOSE } from '../../src/auth/session';
import { AllExceptionsFilter } from '../../src/common/all-exceptions.filter';
import { PrismaService } from '../../src/prisma/prisma.service';

const PASSWORD = 'integration-test-password';
const ADMIN_EMAIL = 'admin@example.com';

let app: INestApplication;
let prisma: PrismaService;
let jwt: JwtService;
let baseUrl: string;
let passwordHash: string;
let ipSequence = 0;

function nextIp(): string {
  ipSequence += 1;
  return `10.20.${Math.floor(ipSequence / 200)}.${(ipSequence % 200) + 1}`;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
  ip?: string;
}

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {
    'x-forwarded-for': options.ip ?? nextIp(),
  };

  if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
  }
  if (options.cookie) {
    headers.cookie = options.cookie;
  }

  return fetch(`${baseUrl}/api${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    redirect: 'manual',
  });
}

function login(body: { email: string; password: string }, ip?: string): Promise<Response> {
  return request('/auth/login', { method: 'POST', body, ip });
}

function cookieFrom(response: Response): string {
  const header = response.headers.getSetCookie().find((value) => value.startsWith(SESSION_COOKIE));
  if (!header) {
    throw new Error('Expected a session cookie');
  }
  return header.split(';')[0] ?? '';
}

function setCookieHeader(response: Response): string {
  return response.headers.getSetCookie().join('\n');
}

async function createAdmin(overrides: Record<string, unknown> = {}) {
  return prisma.adminUser.create({
    data: {
      email: ADMIN_EMAIL,
      name: 'Integration Admin',
      passwordHash,
      language: Language.AR,
      ...overrides,
    },
  });
}

beforeAll(async () => {
  passwordHash = await hash(PASSWORD, { algorithm: Algorithm.Argon2id });

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();

  // Mirror the wiring in src/main.ts that the auth flow depends on.
  app.use(cookieParser());
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  // The throttler keys by request IP; a trusted proxy lets each test use its
  // own forwarded address instead of sharing the loopback bucket.
  app.getHttpAdapter().getInstance().set('trust proxy', true);

  await app.listen(0, '127.0.0.1');
  baseUrl = await app.getUrl();
  prisma = app.get(PrismaService);
  jwt = app.get(JwtService);
});

beforeEach(async () => {
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await app.close();
});

describe('login', () => {
  it('sets an HttpOnly session cookie for the right credentials', async () => {
    await createAdmin();

    const response = await login({ email: ADMIN_EMAIL, password: PASSWORD });
    const body = (await response.json()) as { admin: { email: string; name: string } };

    expect(response.status).toBe(200);
    expect(body.admin).toMatchObject({ email: ADMIN_EMAIL, name: 'Integration Admin' });
    expect(body.admin).not.toHaveProperty('passwordHash');

    const cookie = setCookieHeader(response);
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    expect(cookie).toContain('Path=/');
    expect(cookie).toContain('Max-Age=1800');
    // Plain HTTP in tests must not emit Secure, or a local browser drops it.
    expect(cookie).not.toContain('Secure');

    const stored = await prisma.adminUser.findUniqueOrThrow({ where: { email: ADMIN_EMAIL } });
    expect(stored.lastLoginAt).toBeInstanceOf(Date);
  });

  it('accepts a case-insensitive email with surrounding spaces', async () => {
    await createAdmin();

    const response = await login({ email: ' ADMIN@EXAMPLE.COM ', password: PASSWORD });

    expect(response.status).toBe(200);
  });

  it('rejects a wrong password without revealing whether the account exists', async () => {
    await createAdmin();

    const wrongPassword = await login({ email: ADMIN_EMAIL, password: 'not-the-password' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(await wrongPassword.json()).toMatchObject({ message: 'Invalid email or password.' });
    expect(await unknownEmail.json()).toMatchObject({ message: 'Invalid email or password.' });
  });

  it('locks the account after five failures, then refuses the right password', async () => {
    await createAdmin();
    const ip = nextIp();

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const response = await login({ email: ADMIN_EMAIL, password: 'wrong' }, ip);
      expect(response.status).toBe(401);
    }

    const fifth = await login({ email: ADMIN_EMAIL, password: 'wrong' }, ip);
    expect(fifth.status).toBe(429);

    const correctWhileLocked = await login({ email: ADMIN_EMAIL, password: PASSWORD }, ip);
    expect(correctWhileLocked.status).toBe(429);
    expect(setCookieHeader(correctWhileLocked)).not.toContain(SESSION_COOKIE);

    const stored = await prisma.adminUser.findUniqueOrThrow({ where: { email: ADMIN_EMAIL } });
    expect(stored.failedLoginAttempts).toBe(5);
    expect(stored.lockedUntil?.getTime()).toBeGreaterThan(Date.now());
  });

  it('validates the body', async () => {
    const response = await login({ email: 'not-an-email', password: '' });

    expect(response.status).toBe(400);
  });

  it('returns a challenge instead of a session when 2FA is enabled', async () => {
    await createAdmin({ twoFactorEnabled: true, totpSecretEncrypted: 'encrypted-secret' });

    const response = await login({ email: ADMIN_EMAIL, password: PASSWORD });
    const body = (await response.json()) as { twoFactorRequired: boolean; challengeToken: string };

    expect(response.status).toBe(200);
    expect(body.twoFactorRequired).toBe(true);
    expect(setCookieHeader(response)).not.toContain(SESSION_COOKIE);

    const challenge = await jwt.verifyAsync<{ purpose: string }>(body.challengeToken);
    expect(challenge.purpose).toBe(TWO_FACTOR_PURPOSE);

    const session = await request('/auth/session', {
      cookie: `${SESSION_COOKIE}=${body.challengeToken}`,
    });
    expect(session.status).toBe(401);
  });
});

describe('session protection', () => {
  it('returns the signed-in admin and rejects a missing cookie', async () => {
    await createAdmin();
    const loginResponse = await login({ email: ADMIN_EMAIL, password: PASSWORD });
    const cookie = cookieFrom(loginResponse);

    const withCookie = await request('/auth/session', { cookie });
    const body = (await withCookie.json()) as { admin: { email: string } };

    expect(withCookie.status).toBe(200);
    expect(body.admin.email).toBe(ADMIN_EMAIL);

    const withoutCookie = await request('/auth/session');
    expect(withoutCookie.status).toBe(401);
  });

  it('reissues a token that is close to expiry', async () => {
    const admin = await createAdmin();
    const shortToken = await jwt.signAsync(
      { sub: admin.id, tv: admin.tokenVersion, purpose: SESSION_PURPOSE },
      { expiresIn: 120 },
    );

    const response = await request('/auth/session', {
      cookie: `${SESSION_COOKIE}=${shortToken}`,
    });

    expect(response.status).toBe(200);
    expect(setCookieHeader(response)).toContain('Max-Age=1800');
  });

  it('does not reissue a fresh token', async () => {
    await createAdmin();
    const loginResponse = await login({ email: ADMIN_EMAIL, password: PASSWORD });
    const admin = await prisma.adminUser.findUniqueOrThrow({ where: { email: ADMIN_EMAIL } });
    expect(admin.failedLoginAttempts).toBe(0);

    const response = await request('/auth/session', { cookie: cookieFrom(loginResponse) });

    expect(response.status).toBe(200);
    expect(setCookieHeader(response)).not.toContain(SESSION_COOKIE);
  });

  it('rejects an expired token', async () => {
    const admin = await createAdmin();
    const expired = await jwt.signAsync(
      { sub: admin.id, tv: admin.tokenVersion, purpose: SESSION_PURPOSE },
      { expiresIn: -1 },
    );

    const response = await request('/auth/session', {
      cookie: `${SESSION_COOKIE}=${expired}`,
    });

    expect(response.status).toBe(401);
  });

  it('rejects a token after the account token version changes', async () => {
    await createAdmin();
    const loginResponse = await login({ email: ADMIN_EMAIL, password: PASSWORD });
    const cookie = cookieFrom(loginResponse);

    await prisma.adminUser.update({
      where: { email: ADMIN_EMAIL },
      data: { tokenVersion: { increment: 1 } },
    });

    const response = await request('/auth/session', { cookie });

    expect(response.status).toBe(401);
  });

  it('rejects a malformed cookie value', async () => {
    const response = await request('/auth/session', {
      cookie: `${SESSION_COOKIE}=not-a-jwt`,
    });

    expect(response.status).toBe(401);
  });
});

describe('logout', () => {
  it('expires the session cookie', async () => {
    const response = await request('/auth/logout', { method: 'POST' });

    expect(response.status).toBe(204);
    const cookie = setCookieHeader(response);
    expect(cookie).toContain(`${SESSION_COOKIE}=;`);
    expect(cookie).toContain('Expires=Thu, 01 Jan 1970');
    expect(cookie).toContain('HttpOnly');
  });
});

describe('two-factor', () => {
  interface SetupBody {
    secret: string;
    otpauthUrl: string;
  }

  async function signedInCookie(): Promise<string> {
    const response = await login({ email: ADMIN_EMAIL, password: PASSWORD });
    return cookieFrom(response);
  }

  async function startSetup(cookie: string): Promise<SetupBody> {
    const response = await request('/auth/2fa/setup', { method: 'POST', cookie });
    expect(response.status).toBe(200);
    return (await response.json()) as SetupBody;
  }

  async function enabledAccount(cookie: string) {
    const setup = await startSetup(cookie);
    const enable = await request('/auth/2fa/enable', {
      method: 'POST',
      cookie,
      body: { code: authenticator.generate(setup.secret) },
    });
    expect(enable.status).toBe(200);
    const body = (await enable.json()) as {
      admin: { twoFactorEnabled: boolean };
      recoveryCodes: string[];
    };
    return { ...setup, ...body };
  }

  async function challenge(): Promise<string> {
    const response = await login({ email: ADMIN_EMAIL, password: PASSWORD });
    const body = (await response.json()) as { twoFactorRequired?: boolean; challengeToken: string };
    expect(body.twoFactorRequired).toBe(true);
    return body.challengeToken;
  }

  it('sets up and enables 2FA, then signs in with a code', async () => {
    await createAdmin();
    const cookie = await signedInCookie();

    const setup = await startSetup(cookie);
    expect(setup.secret).toMatch(/^[A-Z2-7]+$/);
    expect(setup.otpauthUrl).toContain('otpauth://totp/');

    const enable = await request('/auth/2fa/enable', {
      method: 'POST',
      cookie,
      body: { code: authenticator.generate(setup.secret) },
    });
    const enabled = (await enable.json()) as {
      admin: { twoFactorEnabled: boolean };
      recoveryCodes: string[];
    };

    expect(enable.status).toBe(200);
    expect(enabled.admin.twoFactorEnabled).toBe(true);
    expect(enabled.recoveryCodes).toHaveLength(10);

    // Enabling does not revoke the session that performed it.
    const session = await request('/auth/session', { cookie });
    expect(session.status).toBe(200);

    const challengeToken = await challenge();
    const verify = await request('/auth/2fa/verify', {
      method: 'POST',
      body: { challengeToken, code: authenticator.generate(setup.secret) },
    });

    expect(verify.status).toBe(200);
    const secondCookie = cookieFrom(verify);
    const protectedResponse = await request('/auth/session', { cookie: secondCookie });
    expect(protectedResponse.status).toBe(200);

    const stored = await prisma.adminUser.findUniqueOrThrow({ where: { email: ADMIN_EMAIL } });
    expect(stored.totpSecretEncrypted).not.toBe(setup.secret);
    expect(stored.recoveryCodeHashes).toHaveLength(10);
    expect(stored.recoveryCodeHashes).not.toContain(enabled.recoveryCodes[0]);
  });

  it('requires a session to start setup', async () => {
    const response = await request('/auth/2fa/setup', { method: 'POST' });

    expect(response.status).toBe(401);
  });

  it('rejects a wrong code at the second step without issuing a cookie', async () => {
    await createAdmin();
    const cookie = await signedInCookie();
    const { secret } = await enabledAccount(cookie);
    const challengeToken = await challenge();

    const response = await request('/auth/2fa/verify', {
      method: 'POST',
      body: { challengeToken, code: wrongTotp(secret) },
    });

    expect(response.status).toBe(401);
    expect(setCookieHeader(response)).not.toContain(SESSION_COOKIE);
  });

  it('accepts a recovery code once and reports the remainder', async () => {
    await createAdmin();
    const cookie = await signedInCookie();
    const { recoveryCodes } = await enabledAccount(cookie);
    const code = recoveryCodes[0] ?? '';

    const firstChallenge = await challenge();
    const first = await request('/auth/recovery', {
      method: 'POST',
      body: { challengeToken: firstChallenge, code },
    });
    expect(first.status).toBe(200);
    const firstBody = (await first.json()) as { remainingRecoveryCodes: number };
    expect(firstBody.remainingRecoveryCodes).toBe(9);
    expect(cookieFrom(first)).toContain(`${SESSION_COOKIE}=`);

    const secondChallenge = await challenge();
    const second = await request('/auth/recovery', {
      method: 'POST',
      body: { challengeToken: secondChallenge, code },
    });
    expect(second.status).toBe(401);
  });

  it('disables 2FA after re-checking the password', async () => {
    await createAdmin();
    const cookie = await signedInCookie();
    await enabledAccount(cookie);

    const wrong = await request('/auth/2fa/disable', {
      method: 'POST',
      cookie,
      body: { password: 'not-the-password' },
    });
    expect(wrong.status).toBe(401);

    const disable = await request('/auth/2fa/disable', {
      method: 'POST',
      cookie,
      body: { password: PASSWORD },
    });
    expect(disable.status).toBe(200);

    const stored = await prisma.adminUser.findUniqueOrThrow({ where: { email: ADMIN_EMAIL } });
    expect(stored.twoFactorEnabled).toBe(false);
    expect(stored.totpSecretEncrypted).toBeNull();
    expect(stored.recoveryCodeHashes).toEqual([]);

    // Password alone signs in again.
    const direct = await login({ email: ADMIN_EMAIL, password: PASSWORD });
    expect(direct.status).toBe(200);
    expect(cookieFrom(direct)).toContain(`${SESSION_COOKIE}=`);
  });
});

/** A six-digit value that is not the current code for this secret. */
function wrongTotp(secret: string): string {
  return authenticator.generate(secret) === '000000' ? '111111' : '000000';
}
