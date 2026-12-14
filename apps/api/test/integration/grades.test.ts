import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Algorithm, hash } from '@node-rs/argon2';
import { Language, Prisma } from '@prisma/client';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../src/app.module';
import { SESSION_COOKIE } from '../../src/auth/session';
import { AllExceptionsFilter } from '../../src/common/all-exceptions.filter';
import { PrismaService } from '../../src/prisma/prisma.service';

const PASSWORD = 'integration-test-password';
const ADMIN_EMAIL = 'grades-admin@example.com';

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

interface GradeBody {
  grade: {
    id: string;
    name: string;
    rate: number;
    sortOrder: number;
    isActive: boolean;
  };
}

interface GradeListBody {
  grades: GradeBody['grade'][];
  total: number;
  page: number;
  pageSize: number;
}

function nextIp(): string {
  ipSequence += 1;
  return `10.41.${Math.floor(ipSequence / 200)}.${(ipSequence % 200) + 1}`;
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
      name: 'Grades Integration Admin',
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

async function createGrade(
  cookie: string,
  body: Record<string, unknown> = {},
): Promise<GradeBody['grade']> {
  const response = await request('/grades', {
    method: 'POST',
    cookie,
    body: { name: 'Grade 3', rate: 1.2, ...body },
  });
  const data = (await response.json()) as GradeBody;
  return data.grade;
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
  // The invariant suite leaves enrollments behind, and an enrollment restricts
  // its grade. Truncate the whole test database so every suite starts clean.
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

describe('grade session protection', () => {
  it('refuses every grade route without a session', async () => {
    const responses = await Promise.all([
      request('/grades'),
      request('/grades', { method: 'POST', body: { name: 'Grade 3', rate: 1.2 } }),
      request('/grades/missing'),
      request('/grades/missing', { method: 'PATCH', body: { rate: 1.5 } }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });
});

describe('creating a grade', () => {
  it('stores the record and returns the public shape', async () => {
    const cookie = await signIn();

    const response = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: '  Grade 6  ', rate: 1.15, sortOrder: 9, isActive: false },
    });
    const body = (await response.json()) as GradeBody;

    expect(response.status).toBe(201);
    expect(body.grade).toMatchObject({
      name: 'Grade 6',
      rate: 1.15,
      sortOrder: 9,
      isActive: false,
    });
  });

  it('defaults the order to zero and the grade to active', async () => {
    const cookie = await signIn();

    const grade = await createGrade(cookie);

    expect(grade.rate).toBe(1.2);
    expect(grade.sortOrder).toBe(0);
    expect(grade.isActive).toBe(true);
  });

  it('validates the name, rate and order', async () => {
    const cookie = await signIn();

    const missingName = await request('/grades', {
      method: 'POST',
      cookie,
      body: { rate: 1.2 },
    });
    const missingRate = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3' },
    });
    const zeroRate = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 0 },
    });
    const highRate = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 100.001 },
    });
    const tooPrecise = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 1.2345 },
    });
    const lowOrder = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 1.2, sortOrder: -1 },
    });
    const highOrder = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 1.2, sortOrder: 1001 },
    });
    const fractionOrder = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 1.2, sortOrder: 1.5 },
    });
    const unknownField = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 1.2, archived: true },
    });
    const badActive = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 1.2, isActive: 'yes' },
    });
    const longName = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'x'.repeat(61), rate: 1.2 },
    });

    for (const response of [
      missingName,
      missingRate,
      zeroRate,
      highRate,
      tooPrecise,
      lowOrder,
      highOrder,
      fractionOrder,
      unknownField,
      badActive,
      longName,
    ]) {
      expect(response.status).toBe(400);
    }
  });

  it('rejects explicit null for non-nullable fields', async () => {
    const cookie = await signIn();

    const nullName = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: null, rate: 1.2 },
    });
    const nullRate = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: null },
    });
    const nullOrder = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 1.2, sortOrder: null },
    });
    const nullActive = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'Grade 3', rate: 1.2, isActive: null },
    });

    expect(nullName.status).toBe(400);
    expect(nullRate.status).toBe(400);
    expect(nullOrder.status).toBe(400);
    expect(nullActive.status).toBe(400);
  });

  it('rejects a duplicate name, ignoring case', async () => {
    const cookie = await signIn();
    await createGrade(cookie, { name: 'Grade 3' });

    const response = await request('/grades', {
      method: 'POST',
      cookie,
      body: { name: 'grade 3', rate: 1.2 },
    });

    expect(response.status).toBe(409);
  });

  it('rejects a case-insensitive duplicate that bypasses the service pre-check', async () => {
    const cookie = await signIn();
    await createGrade(cookie, { name: 'Grade 3' });

    // The database index is the atomic rule; the service check only adds a
    // friendlier message before the write.
    await expect(
      prisma.gradeLevel.create({
        data: { name: 'grade 3', rate: new Prisma.Decimal('1.200') },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});

describe('listing and searching grades', () => {
  it('shows active grades by default, ordered by sort order', async () => {
    const cookie = await signIn();

    await createGrade(cookie, { name: 'Grade 1', sortOrder: 4 });
    await createGrade(cookie, { name: 'KG1', sortOrder: 1 });
    await createGrade(cookie, { name: 'KG2', sortOrder: 2 });
    await createGrade(cookie, { name: 'Grade 2', sortOrder: 5, isActive: false });

    const active = (await (await request('/grades', { cookie })).json()) as GradeListBody;
    const inactive = (await (
      await request('/grades?status=inactive', { cookie })
    ).json()) as GradeListBody;
    const all = (await (await request('/grades?status=all', { cookie })).json()) as GradeListBody;
    const search = (await (await request('/grades?search=kg', { cookie })).json()) as GradeListBody;
    const secondPage = (await (
      await request('/grades?status=all&page=2&pageSize=2', { cookie })
    ).json()) as GradeListBody;

    expect(active.total).toBe(3);
    expect(active.grades.map((grade) => grade.name)).toEqual(['KG1', 'KG2', 'Grade 1']);
    expect(inactive.grades.map((grade) => grade.name)).toEqual(['Grade 2']);
    expect(all.total).toBe(4);
    expect(all.grades.map((grade) => grade.name)).toEqual(['KG1', 'KG2', 'Grade 1', 'Grade 2']);
    expect(search.grades.map((grade) => grade.name)).toEqual(['KG1', 'KG2']);
    expect(secondPage.grades.map((grade) => grade.name)).toEqual(['Grade 1', 'Grade 2']);
  });

  it('rejects an invalid status or page size', async () => {
    const cookie = await signIn();

    const status = await request('/grades?status=deleted', { cookie });
    const pageSize = await request('/grades?pageSize=101', { cookie });
    const page = await request('/grades?page=0', { cookie });

    expect(status.status).toBe(400);
    expect(pageSize.status).toBe(400);
    expect(page.status).toBe(400);
  });
});

describe('reading and updating a grade', () => {
  it('returns one grade and applies a partial patch', async () => {
    const cookie = await signIn();
    const grade = await createGrade(cookie, { rate: 1.2, sortOrder: 4 });

    const read = await request(`/grades/${grade.id}`, { cookie });
    expect(read.status).toBe(200);

    const patch = await request(`/grades/${grade.id}`, {
      method: 'PATCH',
      cookie,
      body: { name: 'Grade 3A', rate: 1.35, sortOrder: 8, isActive: false },
    });
    const patched = (await patch.json()) as GradeBody;

    expect(patch.status).toBe(200);
    expect(patched.grade).toMatchObject({
      id: grade.id,
      name: 'Grade 3A',
      rate: 1.35,
      sortOrder: 8,
      isActive: false,
    });
  });

  it('rejects null for non-nullable fields and a clashing rename', async () => {
    const cookie = await signIn();
    const grade = await createGrade(cookie);
    await createGrade(cookie, { name: 'Grade 4', sortOrder: 7 });

    const nullRate = await request(`/grades/${grade.id}`, {
      method: 'PATCH',
      cookie,
      body: { rate: null },
    });
    const nullOrder = await request(`/grades/${grade.id}`, {
      method: 'PATCH',
      cookie,
      body: { sortOrder: null },
    });
    const nullActive = await request(`/grades/${grade.id}`, {
      method: 'PATCH',
      cookie,
      body: { isActive: null },
    });
    const clash = await request(`/grades/${grade.id}`, {
      method: 'PATCH',
      cookie,
      body: { name: 'grade 4' },
    });

    expect(nullRate.status).toBe(400);
    expect(nullOrder.status).toBe(400);
    expect(nullActive.status).toBe(400);
    expect(clash.status).toBe(409);
  });

  it('returns 404 for an unknown id', async () => {
    const cookie = await signIn();

    const read = await request('/grades/does-not-exist', { cookie });
    const patch = await request('/grades/does-not-exist', {
      method: 'PATCH',
      cookie,
      body: { rate: 1.5 },
    });

    expect(read.status).toBe(404);
    expect(patch.status).toBe(404);
  });
});
