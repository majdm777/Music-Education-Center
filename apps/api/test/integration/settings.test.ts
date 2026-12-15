import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Algorithm, hash } from '@node-rs/argon2';
import { Language } from '@prisma/client';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../src/app.module';
import { SESSION_COOKIE } from '../../src/auth/session';
import { AllExceptionsFilter } from '../../src/common/all-exceptions.filter';
import { PrismaService } from '../../src/prisma/prisma.service';

const PASSWORD = 'integration-test-password';
const ADMIN_EMAIL = 'settings-admin@example.com';

let app: INestApplication;
let prisma: PrismaService;
let baseUrl: string;
let passwordHash: string;
let ipSequence = 0;

interface RequestOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
  ip?: string;
}

async function nextIp(): Promise<string> {
  ipSequence = (ipSequence % 200) + 1;
  return `198.51.100.${ipSequence}`;
}

async function hashPassword(password: string): Promise<string> {
  return hash(password, { algorithm: Algorithm.Argon2id });
}

async function seedAdmin(email = ADMIN_EMAIL): Promise<void> {
  await prisma.adminUser.create({
    data: {
      email,
      name: 'Settings Admin',
      passwordHash,
      language: Language.EN,
    },
  });
}

async function login(email = ADMIN_EMAIL): Promise<string> {
  const res = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password: PASSWORD },
  });
  expect(res.status).toBe(200);
  const cookie = res.headers.get('set-cookie');
  expect(cookie).toBeTruthy();
  return cookie!.split(';')[0]!;
}

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const headers = new Headers({ 'x-forwarded-for': options.ip ?? (await nextIp()) });
  if (options.body !== undefined) headers.set('content-type', 'application/json');
  if (options.cookie) headers.set('cookie', options.cookie);
  return fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

describe('settings API', () => {
  beforeAll(async () => {
    process.env.API_PORT ??= '0';
    process.env.DATABASE_URL ??= 'postgresql://mec:mec@localhost:5432/mec_test';
    process.env.SESSION_SECRET ??= 'test-session-secret-at-least-32-characters-long';
    process.env.CORS_ORIGINS ??= 'http://localhost:3000';
    process.env.PASSWORD_RESET_ENABLED ??= 'false';
    process.env.TRUST_PROXY ??= 'loopback';

    passwordHash = await hashPassword(PASSWORD);

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
    await app.listen(0);

    prisma = app.get(PrismaService);
    const address = app.getHttpServer().address();
    const port = typeof address === 'object' && address ? address.port : 0;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  beforeEach(async () => {
    await prisma.setting.deleteMany();
    await prisma.adminUser.deleteMany();
    await seedAdmin();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('requires a session', async () => {
    const res = await request('/api/settings');
    expect(res.status).toBe(401);
  });

  it('returns defaults when no settings rows exist', async () => {
    const cookie = await login();
    const res = await request('/api/settings', { cookie });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      calendar: { openDays: [1, 2, 3, 4, 5, 6], openTime: '09:00', closeTime: '21:00' },
    });
  });

  it('updates calendar settings and persists them', async () => {
    const cookie = await login();
    const res = await request('/api/settings', {
      method: 'PATCH',
      cookie,
      body: { calendar: { openDays: [1, 3, 5], openTime: '10:00', closeTime: '18:00' } },
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      calendar: { openDays: [1, 3, 5], openTime: '10:00', closeTime: '18:00' },
    });

    const read = await request('/api/settings', { cookie });
    expect(await read.json()).toEqual(body);
  });

  it('rejects invalid calendar settings', async () => {
    const cookie = await login();

    const badRange = await request('/api/settings', {
      method: 'PATCH',
      cookie,
      body: { calendar: { openTime: '18:00', closeTime: '10:00' } },
    });
    expect(badRange.status).toBe(400);

    const emptyDays = await request('/api/settings', {
      method: 'PATCH',
      cookie,
      body: { calendar: { openDays: [] } },
    });
    expect(emptyDays.status).toBe(400);

    const badTime = await request('/api/settings', {
      method: 'PATCH',
      cookie,
      body: { calendar: { openTime: '9am' } },
    });
    expect(badTime.status).toBe(400);
  });
});
