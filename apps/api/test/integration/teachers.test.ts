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
const ADMIN_EMAIL = 'teachers-admin@example.com';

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

interface TeacherBody {
  teacher: {
    id: string;
    fullName: string;
    phone: string | null;
    payNotes: string | null;
    isActive: boolean;
  };
}

interface TeacherListBody {
  teachers: TeacherBody['teacher'][];
  total: number;
  page: number;
  pageSize: number;
}

function nextIp(): string {
  ipSequence += 1;
  return `10.31.${Math.floor(ipSequence / 200)}.${(ipSequence % 200) + 1}`;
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
      name: 'Teachers Integration Admin',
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

async function createTeacher(
  cookie: string,
  body: Record<string, unknown> = {},
): Promise<TeacherBody['teacher']> {
  const response = await request('/teachers', {
    method: 'POST',
    cookie,
    body: { fullName: 'Nadia Khoury', ...body },
  });
  const data = (await response.json()) as TeacherBody;
  return data.teacher;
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
  // No enrollments, sessions, or expenses reference these teachers.
  await prisma.teacher.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await app.close();
});

describe('teacher session protection', () => {
  it('refuses every teacher route without a session', async () => {
    const responses = await Promise.all([
      request('/teachers'),
      request('/teachers', { method: 'POST', body: { fullName: 'No Session' } }),
      request('/teachers/missing'),
      request('/teachers/missing', { method: 'PATCH', body: { phone: '1' } }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });
});

describe('creating a teacher', () => {
  it('stores the record and returns the public shape', async () => {
    const cookie = await signIn();

    const response = await request('/teachers', {
      method: 'POST',
      cookie,
      body: {
        fullName: '  Nadia Khoury  ',
        phone: ' +961 70 555 444 ',
        payNotes: '  50% of each one-on-one lesson. ',
      },
    });
    const body = (await response.json()) as TeacherBody;

    expect(response.status).toBe(201);
    expect(body.teacher).toMatchObject({
      fullName: 'Nadia Khoury',
      phone: '+961 70 555 444',
      payNotes: '50% of each one-on-one lesson.',
      isActive: true,
    });
  });

  it('stores empty optional fields as null and accepts an inactive teacher', async () => {
    const cookie = await signIn();

    const teacher = await createTeacher(cookie, { phone: '', payNotes: '   ', isActive: false });

    expect(teacher.phone).toBeNull();
    expect(teacher.payNotes).toBeNull();
    expect(teacher.isActive).toBe(false);
  });

  it('validates the body', async () => {
    const cookie = await signIn();

    const missingName = await request('/teachers', {
      method: 'POST',
      cookie,
      body: { phone: '123' },
    });
    const unknownField = await request('/teachers', {
      method: 'POST',
      cookie,
      body: { fullName: 'Omar', isArchived: true },
    });
    const badActive = await request('/teachers', {
      method: 'POST',
      cookie,
      body: { fullName: 'Omar', isActive: 'yes' },
    });
    const longName = await request('/teachers', {
      method: 'POST',
      cookie,
      body: { fullName: 'x'.repeat(121) },
    });

    expect(missingName.status).toBe(400);
    expect(unknownField.status).toBe(400);
    expect(badActive.status).toBe(400);
    expect(longName.status).toBe(400);
  });
});

describe('listing and searching teachers', () => {
  it('shows active teachers by default and filters by search, status and page', async () => {
    const cookie = await signIn();

    await createTeacher(cookie, { fullName: 'Nadia Khoury', phone: '+961 70 555 444' });
    await createTeacher(cookie, {
      fullName: 'Samir Aoun',
      payNotes: 'Fixed monthly salary.',
    });
    await createTeacher(cookie, { fullName: 'Jad Rizk', isActive: false });

    const active = (await (await request('/teachers', { cookie })).json()) as TeacherListBody;
    const inactive = (await (
      await request('/teachers?status=inactive', { cookie })
    ).json()) as TeacherListBody;
    const all = (await (
      await request('/teachers?status=all', { cookie })
    ).json()) as TeacherListBody;
    const search = (await (
      await request('/teachers?search=khoury', { cookie })
    ).json()) as TeacherListBody;
    const phone = (await (
      await request('/teachers?search=555%20444', { cookie })
    ).json()) as TeacherListBody;
    const notes = (await (
      await request('/teachers?search=salary', { cookie })
    ).json()) as TeacherListBody;
    const secondPage = (await (
      await request('/teachers?status=all&page=2&pageSize=2', { cookie })
    ).json()) as TeacherListBody;

    expect(active.total).toBe(2);
    expect(active.teachers.map((teacher) => teacher.fullName)).toEqual([
      'Nadia Khoury',
      'Samir Aoun',
    ]);
    expect(inactive.teachers.map((teacher) => teacher.fullName)).toEqual(['Jad Rizk']);
    expect(all.total).toBe(3);
    // Active teachers stay ahead of inactive ones, then alphabetical.
    expect(all.teachers.map((teacher) => teacher.fullName)).toEqual([
      'Nadia Khoury',
      'Samir Aoun',
      'Jad Rizk',
    ]);
    expect(search.teachers.map((teacher) => teacher.fullName)).toEqual(['Nadia Khoury']);
    expect(phone.teachers.map((teacher) => teacher.fullName)).toEqual(['Nadia Khoury']);
    expect(notes.teachers.map((teacher) => teacher.fullName)).toEqual(['Samir Aoun']);
    expect(secondPage.teachers.map((teacher) => teacher.fullName)).toEqual(['Jad Rizk']);
  });

  it('rejects an invalid status or page size', async () => {
    const cookie = await signIn();

    const status = await request('/teachers?status=deleted', { cookie });
    const pageSize = await request('/teachers?pageSize=101', { cookie });
    const page = await request('/teachers?page=0', { cookie });

    expect(status.status).toBe(400);
    expect(pageSize.status).toBe(400);
    expect(page.status).toBe(400);
  });
});

describe('reading and updating a teacher', () => {
  it('returns one teacher and applies a partial patch', async () => {
    const cookie = await signIn();
    const teacher = await createTeacher(cookie, {
      phone: '+961 70 555 444',
      payNotes: 'Old terms',
    });

    const read = await request(`/teachers/${teacher.id}`, { cookie });
    expect(read.status).toBe(200);

    const patch = await request(`/teachers/${teacher.id}`, {
      method: 'PATCH',
      cookie,
      body: { phone: '+961 76 999 888', payNotes: '', isActive: false },
    });
    const patched = (await patch.json()) as TeacherBody;

    expect(patch.status).toBe(200);
    expect(patched.teacher.phone).toBe('+961 76 999 888');
    expect(patched.teacher.payNotes).toBeNull();
    expect(patched.teacher.isActive).toBe(false);
    expect(patched.teacher.fullName).toBe('Nadia Khoury');
  });

  it('returns 404 for an unknown id', async () => {
    const cookie = await signIn();

    const read = await request('/teachers/does-not-exist', { cookie });
    const patch = await request('/teachers/does-not-exist', {
      method: 'PATCH',
      cookie,
      body: { phone: '1' },
    });

    expect(read.status).toBe(404);
    expect(patch.status).toBe(404);
  });
});
