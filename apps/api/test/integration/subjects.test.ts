import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Algorithm, hash } from '@node-rs/argon2';
import { ClassFormat, Language, Prisma } from '@prisma/client';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../src/app.module';
import { SESSION_COOKIE } from '../../src/auth/session';
import { AllExceptionsFilter } from '../../src/common/all-exceptions.filter';
import { PrismaService } from '../../src/prisma/prisma.service';

const PASSWORD = 'integration-test-password';
const ADMIN_EMAIL = 'subjects-admin@example.com';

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

interface SubjectBody {
  subject: {
    id: string;
    name: string;
    type: 'MUSIC' | 'EDUCATION';
    groupPrice: number;
    oneOnOnePrice: number;
    monthlySessions: number | null;
    groupMinutes: number | null;
    oneOnOneMinutes: number | null;
    isActive: boolean;
  };
}

interface SubjectListBody {
  subjects: SubjectBody['subject'][];
  total: number;
  page: number;
  pageSize: number;
}

function nextIp(): string {
  ipSequence += 1;
  return `10.32.${Math.floor(ipSequence / 200)}.${(ipSequence % 200) + 1}`;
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
      name: 'Subjects Integration Admin',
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

async function createSubject(
  cookie: string,
  body: Record<string, unknown> = {},
): Promise<SubjectBody['subject']> {
  const response = await request('/subjects', {
    method: 'POST',
    cookie,
    body: {
      name: 'Piano',
      type: 'MUSIC',
      groupPrice: 40,
      oneOnOnePrice: 60,
      ...body,
    },
  });
  const data = (await response.json()) as SubjectBody;
  return data.subject;
}

/** Creates a valid music enrollment so the subject can no longer change type. */
async function enrollStudent(subjectId: string): Promise<void> {
  const student = await prisma.student.create({ data: { fullName: 'Enrolled Student' } });
  const teacher = await prisma.teacher.create({ data: { fullName: 'Enrolled Teacher' } });

  await prisma.enrollment.create({
    data: {
      type: 'MUSIC',
      studentId: student.id,
      subjectId,
      teacherId: teacher.id,
      format: ClassFormat.GROUP,
      startDate: new Date('2026-12-01'),
      sessionsPerMonth: 4,
      monthlyPrice: new Prisma.Decimal('40.00'),
    },
  });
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
  // Enrollments restrict a subject delete, and the type-change tests add them.
  await prisma.enrollment.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.student.deleteMany();
  await prisma.teacher.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await app.close();
});

describe('subject session protection', () => {
  it('refuses every subject route without a session', async () => {
    const responses = await Promise.all([
      request('/subjects'),
      request('/subjects', {
        method: 'POST',
        body: { name: 'Piano', type: 'MUSIC', groupPrice: 40, oneOnOnePrice: 60 },
      }),
      request('/subjects/missing'),
      request('/subjects/missing', { method: 'PATCH', body: { isActive: false } }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });
});

describe('creating a subject', () => {
  it('stores the record and returns the public shape', async () => {
    const cookie = await signIn();

    const response = await request('/subjects', {
      method: 'POST',
      cookie,
      body: {
        name: '  Piano  ',
        type: 'MUSIC',
        groupPrice: 40.5,
        oneOnOnePrice: 60,
        monthlySessions: 4,
        groupMinutes: 45,
        oneOnOneMinutes: 30,
      },
    });
    const body = (await response.json()) as SubjectBody;

    expect(response.status).toBe(201);
    expect(body.subject).toMatchObject({
      name: 'Piano',
      type: 'MUSIC',
      groupPrice: 40.5,
      oneOnOnePrice: 60,
      monthlySessions: 4,
      groupMinutes: 45,
      oneOnOneMinutes: 30,
      isActive: true,
    });
  });

  it('drops the session allowance for an education subject', async () => {
    const cookie = await signIn();

    const subject = await createSubject(cookie, {
      name: 'Agenda',
      type: 'EDUCATION',
      monthlySessions: 8,
      isActive: false,
    });

    expect(subject.monthlySessions).toBeNull();
    expect(subject.isActive).toBe(false);
  });

  it('allows the same name under the other type', async () => {
    const cookie = await signIn();

    await createSubject(cookie, { name: 'English', type: 'MUSIC' });
    const response = await request('/subjects', {
      method: 'POST',
      cookie,
      body: { name: 'English', type: 'EDUCATION', groupPrice: 20, oneOnOnePrice: 30 },
    });

    expect(response.status).toBe(201);
  });

  it('validates the body and the price rules', async () => {
    const cookie = await signIn();

    const missingPrice = await request('/subjects', {
      method: 'POST',
      cookie,
      body: { name: 'Violin', type: 'MUSIC', groupPrice: 40 },
    });
    const unknownField = await request('/subjects', {
      method: 'POST',
      cookie,
      body: {
        name: 'Violin',
        type: 'MUSIC',
        groupPrice: 40,
        oneOnOnePrice: 60,
        isArchived: true,
      },
    });
    const badType = await request('/subjects', {
      method: 'POST',
      cookie,
      body: { name: 'Violin', type: 'SPORT', groupPrice: 40, oneOnOnePrice: 60 },
    });
    const negative = await request('/subjects', {
      method: 'POST',
      cookie,
      body: { name: 'Violin', type: 'MUSIC', groupPrice: -1, oneOnOnePrice: 60 },
    });
    const cents = await request('/subjects', {
      method: 'POST',
      cookie,
      body: { name: 'Violin', type: 'MUSIC', groupPrice: 40.001, oneOnOnePrice: 60 },
    });
    const inverted = await request('/subjects', {
      method: 'POST',
      cookie,
      body: { name: 'Violin', type: 'MUSIC', groupPrice: 60, oneOnOnePrice: 40 },
    });
    const zeroSessions = await request('/subjects', {
      method: 'POST',
      cookie,
      body: {
        name: 'Violin',
        type: 'MUSIC',
        groupPrice: 40,
        oneOnOnePrice: 60,
        monthlySessions: 0,
      },
    });

    expect(missingPrice.status).toBe(400);
    expect(unknownField.status).toBe(400);
    expect(badType.status).toBe(400);
    expect(negative.status).toBe(400);
    expect(cents.status).toBe(400);
    expect(inverted.status).toBe(400);
    expect(zeroSessions.status).toBe(400);
  });

  it('rejects a duplicate name for the same type, ignoring case', async () => {
    const cookie = await signIn();
    await createSubject(cookie, { name: 'Piano' });

    const response = await request('/subjects', {
      method: 'POST',
      cookie,
      body: { name: 'piano', type: 'MUSIC', groupPrice: 40, oneOnOnePrice: 60 },
    });

    expect(response.status).toBe(409);
  });

  it('rejects a case-insensitive duplicate that bypasses the service pre-check', async () => {
    const cookie = await signIn();
    await createSubject(cookie, { name: 'Piano' });

    // The database index is the atomic rule; the service check only adds a
    // friendlier message before the write.
    await expect(
      prisma.subject.create({
        data: {
          name: 'piano',
          type: 'MUSIC',
          groupPrice: new Prisma.Decimal(0),
          oneOnOnePrice: new Prisma.Decimal(0),
        },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});

describe('listing and searching subjects', () => {
  it('lists every type by default and filters by search, type and page', async () => {
    const cookie = await signIn();

    await createSubject(cookie, { name: 'Guitar' });
    await createSubject(cookie, {
      name: 'Math',
      type: 'EDUCATION',
      groupPrice: 20,
      oneOnOnePrice: 30,
      isActive: false,
    });
    await createSubject(cookie, { name: 'Piano' });

    const all = (await (await request('/subjects', { cookie })).json()) as SubjectListBody;
    const music = (await (
      await request('/subjects?type=MUSIC', { cookie })
    ).json()) as SubjectListBody;
    const education = (await (
      await request('/subjects?type=EDUCATION', { cookie })
    ).json()) as SubjectListBody;
    const search = (await (
      await request('/subjects?search=pia', { cookie })
    ).json()) as SubjectListBody;
    const secondPage = (await (
      await request('/subjects?page=2&pageSize=2', { cookie })
    ).json()) as SubjectListBody;

    expect(all.total).toBe(3);
    // Active subjects first, then alphabetical.
    expect(all.subjects.map((subject) => subject.name)).toEqual(['Guitar', 'Piano', 'Math']);
    expect(music.subjects.map((subject) => subject.name)).toEqual(['Guitar', 'Piano']);
    expect(education.subjects.map((subject) => subject.name)).toEqual(['Math']);
    expect(search.subjects.map((subject) => subject.name)).toEqual(['Piano']);
    expect(secondPage.subjects.map((subject) => subject.name)).toEqual(['Math']);
  });

  it('rejects an invalid type, page size or page', async () => {
    const cookie = await signIn();

    const type = await request('/subjects?type=SPORT', { cookie });
    const pageSize = await request('/subjects?pageSize=101', { cookie });
    const page = await request('/subjects?page=0', { cookie });

    expect(type.status).toBe(400);
    expect(pageSize.status).toBe(400);
    expect(page.status).toBe(400);
  });
});

describe('reading and updating a subject', () => {
  it('returns one subject and applies a partial patch', async () => {
    const cookie = await signIn();
    const subject = await createSubject(cookie, {
      monthlySessions: 4,
      groupMinutes: 45,
    });

    const read = await request(`/subjects/${subject.id}`, { cookie });
    expect(read.status).toBe(200);

    const patch = await request(`/subjects/${subject.id}`, {
      method: 'PATCH',
      cookie,
      body: { groupPrice: 45, oneOnOnePrice: 70, monthlySessions: null, isActive: false },
    });
    const patched = (await patch.json()) as SubjectBody;

    expect(patch.status).toBe(200);
    expect(patched.subject.groupPrice).toBe(45);
    expect(patched.subject.oneOnOnePrice).toBe(70);
    expect(patched.subject.monthlySessions).toBeNull();
    expect(patched.subject.groupMinutes).toBe(45);
    expect(patched.subject.isActive).toBe(false);
  });

  it('clears the session allowance when a subject becomes education', async () => {
    const cookie = await signIn();
    const subject = await createSubject(cookie, { monthlySessions: 4 });

    const patch = await request(`/subjects/${subject.id}`, {
      method: 'PATCH',
      cookie,
      body: { type: 'EDUCATION' },
    });
    const patched = (await patch.json()) as SubjectBody;

    expect(patched.subject.type).toBe('EDUCATION');
    expect(patched.subject.monthlySessions).toBeNull();
  });

  it('refuses a type change when the subject already has enrollments', async () => {
    const cookie = await signIn();
    const subject = await createSubject(cookie, { monthlySessions: 4 });
    await enrollStudent(subject.id);

    const patch = await request(`/subjects/${subject.id}`, {
      method: 'PATCH',
      cookie,
      body: { type: 'EDUCATION' },
    });
    const body = (await patch.json()) as { code?: string };
    const read = (await (
      await request(`/subjects/${subject.id}`, { cookie })
    ).json()) as SubjectBody;

    expect(patch.status).toBe(409);
    expect(body.code).toBe('SUBJECT_TYPE_LOCKED');
    // The rollback keeps the price book and the enrollment untouched.
    expect(read.subject.type).toBe('MUSIC');
    expect(read.subject.monthlySessions).toBe(4);
  });

  it('rejects null for non-nullable fields but clears nullable ones', async () => {
    const cookie = await signIn();
    const subject = await createSubject(cookie, { monthlySessions: 4 });

    const nullPrice = await request('/subjects', {
      method: 'POST',
      cookie,
      body: { name: 'Violin', type: 'MUSIC', groupPrice: null, oneOnOnePrice: 60 },
    });
    const nullName = await request(`/subjects/${subject.id}`, {
      method: 'PATCH',
      cookie,
      body: { name: null },
    });
    const nullActive = await request(`/subjects/${subject.id}`, {
      method: 'PATCH',
      cookie,
      body: { isActive: null },
    });
    const nullMinutes = await request(`/subjects/${subject.id}`, {
      method: 'PATCH',
      cookie,
      body: { groupMinutes: null },
    });

    expect(nullPrice.status).toBe(400);
    expect(nullName.status).toBe(400);
    expect(nullActive.status).toBe(400);
    expect(nullMinutes.status).toBe(200);
  });

  it('rejects a price update below the stored group price', async () => {
    const cookie = await signIn();
    const subject = await createSubject(cookie, { groupPrice: 40, oneOnOnePrice: 60 });

    const patch = await request(`/subjects/${subject.id}`, {
      method: 'PATCH',
      cookie,
      body: { oneOnOnePrice: 39.99 },
    });

    expect(patch.status).toBe(400);
  });

  it('rejects a rename that clashes with another subject of the same type', async () => {
    const cookie = await signIn();
    const subject = await createSubject(cookie, { name: 'Piano' });
    await createSubject(cookie, { name: 'Guitar' });

    const patch = await request(`/subjects/${subject.id}`, {
      method: 'PATCH',
      cookie,
      body: { name: 'guitar' },
    });

    expect(patch.status).toBe(409);
  });

  it('returns 404 for an unknown id', async () => {
    const cookie = await signIn();

    const read = await request('/subjects/does-not-exist', { cookie });
    const patch = await request('/subjects/does-not-exist', {
      method: 'PATCH',
      cookie,
      body: { isActive: false },
    });

    expect(read.status).toBe(404);
    expect(patch.status).toBe(404);
  });
});
