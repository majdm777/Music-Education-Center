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
const ADMIN_EMAIL = 'expenses-admin@example.com';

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

interface ExpenseBody {
  expense: {
    id: string;
    category: string;
    description: string;
    date: string;
    teacherId: string | null;
    teacherName: string | null;
    notes: string | null;
    amount: number;
    currency: 'USD' | 'LBP';
    lbpPerUsd: number;
    amountUsd: number;
    voidedAt: string | null;
  };
}

interface ExpenseListBody {
  expenses: ExpenseBody['expense'][];
  total: number;
  page: number;
  pageSize: number;
}

function nextIp(): string {
  ipSequence += 1;
  return `10.61.${Math.floor(ipSequence / 200)}.${(ipSequence % 200) + 1}`;
}

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  const headers: Record<string, string> = { 'x-forwarded-for': options.ip ?? nextIp() };
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.cookie) headers.cookie = options.cookie;
  return fetch(`${baseUrl}/api${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    redirect: 'manual',
  });
}

async function signIn(): Promise<string> {
  await prisma.adminUser.create({
    data: { email: ADMIN_EMAIL, name: 'Expenses Admin', passwordHash, language: Language.AR },
  });
  const response = await request('/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: PASSWORD },
  });
  const header = response.headers.getSetCookie().find((value) => value.startsWith(SESSION_COOKIE));
  if (!header) throw new Error('Expected a session cookie');
  return header.split(';')[0] ?? '';
}

async function createExpense(
  cookie: string,
  body: Record<string, unknown> = {},
): Promise<ExpenseBody['expense']> {
  const response = await request('/expenses', {
    method: 'POST',
    cookie,
    body: {
      category: 'RENT',
      description: 'Office rent',
      date: '2026-12-01',
      amount: 100,
      currency: 'USD',
      lbpPerUsd: 89500,
      ...body,
    },
  });
  const data = (await response.json()) as ExpenseBody;
  return data.expense;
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

describe('expense session protection', () => {
  it('refuses expense routes without a session', async () => {
    const responses = await Promise.all([
      request('/expenses'),
      request('/expenses', {
        method: 'POST',
        body: {
          category: 'RENT',
          description: 'x',
          date: '2026-12-01',
          amount: 1,
          currency: 'USD',
          lbpPerUsd: 1,
        },
      }),
      request('/expenses/missing'),
      request('/expenses/missing', { method: 'PATCH', body: { description: 'x' } }),
      request('/expenses/missing/void', { method: 'POST' }),
    ]);
    for (const response of responses) expect(response.status).toBe(401);
  });
});

describe('creating an expense', () => {
  it('stores a USD expense and snapshots amountUsd', async () => {
    const cookie = await signIn();
    const response = await request('/expenses', {
      method: 'POST',
      cookie,
      body: {
        category: 'RENT',
        description: '  Office rent  ',
        date: '2026-12-01',
        amount: 100,
        currency: 'USD',
        lbpPerUsd: 89500,
      },
    });
    const body = (await response.json()) as ExpenseBody;

    expect(response.status).toBe(201);
    expect(body.expense).toMatchObject({
      category: 'RENT',
      description: 'Office rent',
      date: '2026-12-01',
      amount: 100,
      currency: 'USD',
      lbpPerUsd: 89500,
      amountUsd: 100,
      voidedAt: null,
      teacherId: null,
    });
  });

  it('stores an LBP expense with converted USD value', async () => {
    const cookie = await signIn();
    const response = await request('/expenses', {
      method: 'POST',
      cookie,
      body: {
        category: 'UTILITIES',
        description: 'Generator',
        date: '2026-12-01',
        amount: 8950000,
        currency: 'LBP',
        lbpPerUsd: 89500,
      },
    });
    const body = (await response.json()) as ExpenseBody;

    expect(response.status).toBe(201);
    expect(body.expense.amount).toBe(8950000);
    expect(body.expense.amountUsd).toBe(100);
  });

  it('links an optional teacher', async () => {
    const cookie = await signIn();
    const teacher = await prisma.teacher.create({ data: { fullName: 'Maya' } });

    const expense = await createExpense(cookie, {
      category: 'TEACHER_PAY',
      teacherId: teacher.id,
      description: 'Pay',
    });

    expect(expense.teacherId).toBe(teacher.id);
    expect(expense.teacherName).toBe('Maya');
  });

  it('rejects an invalid date', async () => {
    const cookie = await signIn();
    const response = await request('/expenses', {
      method: 'POST',
      cookie,
      body: {
        category: 'RENT',
        description: 'x',
        date: '2026-02-31',
        amount: 1,
        currency: 'USD',
        lbpPerUsd: 1,
      },
    });
    expect(response.status).toBe(400);
  });
});

describe('listing expenses', () => {
  it('lists active expenses newest-first and excludes voided by default', async () => {
    const cookie = await signIn();
    const old = await createExpense(cookie, { date: '2026-01-01', description: 'Old' });
    const newer = await createExpense(cookie, { date: '2026-12-01', description: 'New' });
    const voided = await createExpense(cookie, { date: '2026-11-01', description: 'Voided' });
    await request(`/expenses/${voided.id}/void`, { method: 'POST', cookie });

    const response = await request('/expenses', { cookie });
    const body = (await response.json()) as ExpenseListBody;

    expect(response.status).toBe(200);
    expect(body.total).toBe(2);
    expect(body.expenses.map((e) => e.id)).toEqual([newer.id, old.id]);
  });

  it('filters by category and can show voided', async () => {
    const cookie = await signIn();
    await createExpense(cookie, { category: 'RENT', description: 'Rent' });
    const pay = await createExpense(cookie, { category: 'TEACHER_PAY', description: 'Pay' });
    await request(`/expenses/${pay.id}/void`, { method: 'POST', cookie });

    const response = await request('/expenses?category=TEACHER_PAY&status=voided', { cookie });
    const body = (await response.json()) as ExpenseListBody;

    expect(response.status).toBe(200);
    expect(body.total).toBe(1);
    expect(body.expenses[0]?.id).toBe(pay.id);
  });
});

describe('updating and voiding expenses', () => {
  it('updates an expense and recomputes amountUsd', async () => {
    const cookie = await signIn();
    const created = await createExpense(cookie, { amount: 100, currency: 'USD', lbpPerUsd: 89500 });

    const response = await request(`/expenses/${created.id}`, {
      method: 'PATCH',
      cookie,
      body: { amount: 8950000, currency: 'LBP', lbpPerUsd: 89500 },
    });
    const body = (await response.json()) as ExpenseBody;

    expect(response.status).toBe(200);
    expect(body.expense.amountUsd).toBe(100);
    expect(body.expense.currency).toBe('LBP');
  });

  it('voids an expense and blocks further edits', async () => {
    const cookie = await signIn();
    const created = await createExpense(cookie);

    const voidResponse = await request(`/expenses/${created.id}/void`, { method: 'POST', cookie });
    const voidBody = (await voidResponse.json()) as ExpenseBody;
    expect(voidResponse.status).toBe(201);
    expect(voidBody.expense.voidedAt).toEqual(expect.any(String));

    const editResponse = await request(`/expenses/${created.id}`, {
      method: 'PATCH',
      cookie,
      body: { description: 'nope' },
    });
    expect(editResponse.status).toBe(409);
  });

  it('rejects double void', async () => {
    const cookie = await signIn();
    const created = await createExpense(cookie);
    await request(`/expenses/${created.id}/void`, { method: 'POST', cookie });

    const response = await request(`/expenses/${created.id}/void`, { method: 'POST', cookie });
    expect(response.status).toBe(409);
  });
});
