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
const ADMIN_EMAIL = 'exchange-rates-admin@example.com';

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

interface RateBody {
  rate: {
    id: string;
    lbpPerUsd: number;
    effectiveDate: string;
    createdAt: string;
    updatedAt: string;
  };
}

interface RateListBody {
  rates: RateBody['rate'][];
  total: number;
  page: number;
  pageSize: number;
}

function nextIp(): string {
  ipSequence += 1;
  return `10.51.${Math.floor(ipSequence / 200)}.${(ipSequence % 200) + 1}`;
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

async function signIn(): Promise<string> {
  await prisma.adminUser.create({
    data: {
      email: ADMIN_EMAIL,
      name: 'Exchange Rates Integration Admin',
      passwordHash,
      language: Language.AR,
    },
  });

  const response = await request('/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: PASSWORD },
  });
  const header = response.headers.getSetCookie().find((value) => value.startsWith(SESSION_COOKIE));
  if (!header) {
    throw new Error('Expected a session cookie');
  }
  return header.split(';')[0] ?? '';
}

async function createRate(
  cookie: string,
  body: Record<string, unknown> = {},
): Promise<RateBody['rate']> {
  const response = await request('/exchange-rates', {
    method: 'POST',
    cookie,
    body: { lbpPerUsd: 89500, effectiveDate: '2026-12-15', ...body },
  });
  const data = (await response.json()) as RateBody;
  return data.rate;
}

beforeAll(async () => {
  passwordHash = await hash(PASSWORD, { algorithm: Algorithm.Argon2id });

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();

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
  app.getHttpAdapter().getInstance().set('trust proxy', true);

  await app.listen(0, '127.0.0.1');
  baseUrl = await app.getUrl();
  prisma = app.get(PrismaService);
});

beforeEach(async () => {
  await prisma.$executeRaw`
    TRUNCATE TABLE
      "AdminUser", "ExchangeRate", "Expense", "LedgerEntry", "Session",
      "Enrollment", "GradeLevel", "Subject", "Teacher", "Student", "Setting"
    RESTART IDENTITY CASCADE
  `;
});

afterAll(async () => {
  await app.close();
});

describe('exchange rate session protection', () => {
  it('refuses every exchange-rate route without a session', async () => {
    const responses = await Promise.all([
      request('/exchange-rates'),
      request('/exchange-rates', {
        method: 'POST',
        body: { lbpPerUsd: 89500, effectiveDate: '2026-12-15' },
      }),
      request('/exchange-rates/missing'),
      request('/exchange-rates/missing', { method: 'PATCH', body: { lbpPerUsd: 90000 } }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });
});

describe('creating an exchange rate', () => {
  it('stores the rate and returns the public shape', async () => {
    const cookie = await signIn();

    const response = await request('/exchange-rates', {
      method: 'POST',
      cookie,
      body: { lbpPerUsd: 89500.5, effectiveDate: '2026-12-15' },
    });
    const body = (await response.json()) as RateBody;

    expect(response.status).toBe(201);
    expect(body.rate).toMatchObject({
      lbpPerUsd: 89500.5,
      effectiveDate: '2026-12-15',
    });
    expect(body.rate.id).toEqual(expect.any(String));
  });

  it('rejects an invalid calendar date', async () => {
    const cookie = await signIn();

    const response = await request('/exchange-rates', {
      method: 'POST',
      cookie,
      body: { lbpPerUsd: 89500, effectiveDate: '2026-02-31' },
    });

    expect(response.status).toBe(400);
  });

  it('rejects a duplicate effective date', async () => {
    const cookie = await signIn();
    await createRate(cookie, { effectiveDate: '2026-12-15' });

    const response = await request('/exchange-rates', {
      method: 'POST',
      cookie,
      body: { lbpPerUsd: 90000, effectiveDate: '2026-12-15' },
    });
    const body = (await response.json()) as { message?: string };

    expect(response.status).toBe(409);
    expect(body.message).toMatch(/already exists/i);
  });

  it('rejects a non-positive rate', async () => {
    const cookie = await signIn();

    const response = await request('/exchange-rates', {
      method: 'POST',
      cookie,
      body: { lbpPerUsd: 0, effectiveDate: '2026-12-15' },
    });

    expect(response.status).toBe(400);
  });
});

describe('listing exchange rates', () => {
  it('returns newest effective date first', async () => {
    const cookie = await signIn();
    await createRate(cookie, { lbpPerUsd: 80000, effectiveDate: '2026-01-01' });
    await createRate(cookie, { lbpPerUsd: 90000, effectiveDate: '2026-12-01' });
    await createRate(cookie, { lbpPerUsd: 85000, effectiveDate: '2026-06-01' });

    const response = await request('/exchange-rates', { cookie });
    const body = (await response.json()) as RateListBody;

    expect(response.status).toBe(200);
    expect(body.total).toBe(3);
    expect(body.rates.map((rate) => rate.effectiveDate)).toEqual([
      '2026-12-01',
      '2026-06-01',
      '2026-01-01',
    ]);
  });

  it('paginates results', async () => {
    const cookie = await signIn();
    await createRate(cookie, { lbpPerUsd: 80000, effectiveDate: '2026-01-01' });
    await createRate(cookie, { lbpPerUsd: 85000, effectiveDate: '2026-02-01' });
    await createRate(cookie, { lbpPerUsd: 90000, effectiveDate: '2026-03-01' });

    const response = await request('/exchange-rates?page=2&pageSize=2', { cookie });
    const body = (await response.json()) as RateListBody;

    expect(response.status).toBe(200);
    expect(body.total).toBe(3);
    expect(body.page).toBe(2);
    expect(body.pageSize).toBe(2);
    expect(body.rates).toHaveLength(1);
    expect(body.rates[0]?.effectiveDate).toBe('2026-01-01');
  });
});

describe('updating an exchange rate', () => {
  it('updates the rate value', async () => {
    const cookie = await signIn();
    const created = await createRate(cookie, { lbpPerUsd: 89500, effectiveDate: '2026-12-15' });

    const response = await request(`/exchange-rates/${created.id}`, {
      method: 'PATCH',
      cookie,
      body: { lbpPerUsd: 90000 },
    });
    const body = (await response.json()) as RateBody;

    expect(response.status).toBe(200);
    expect(body.rate).toMatchObject({
      id: created.id,
      lbpPerUsd: 90000,
      effectiveDate: '2026-12-15',
    });
  });

  it('rejects changing the date to an existing one', async () => {
    const cookie = await signIn();
    await createRate(cookie, { lbpPerUsd: 80000, effectiveDate: '2026-01-01' });
    const second = await createRate(cookie, { lbpPerUsd: 90000, effectiveDate: '2026-12-01' });

    const response = await request(`/exchange-rates/${second.id}`, {
      method: 'PATCH',
      cookie,
      body: { effectiveDate: '2026-01-01' },
    });

    expect(response.status).toBe(409);
  });

  it('returns 404 for a missing rate', async () => {
    const cookie = await signIn();

    const response = await request('/exchange-rates/missing', {
      method: 'PATCH',
      cookie,
      body: { lbpPerUsd: 90000 },
    });

    expect(response.status).toBe(404);
  });
});
