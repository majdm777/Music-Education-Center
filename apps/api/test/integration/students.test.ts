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
const ADMIN_EMAIL = 'students-admin@example.com';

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

interface StudentBody {
  student: {
    id: string;
    fullName: string;
    birthDate: string | null;
    phone: string | null;
    parentName: string | null;
    parentPhone: string | null;
    school: string | null;
    notes: string | null;
    isArchived: boolean;
  };
}

interface StudentListBody {
  students: StudentBody['student'][];
  total: number;
  page: number;
  pageSize: number;
}

function nextIp(): string {
  ipSequence += 1;
  return `10.30.${Math.floor(ipSequence / 200)}.${(ipSequence % 200) + 1}`;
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
      name: 'Students Integration Admin',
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

async function createStudent(
  cookie: string,
  body: Record<string, unknown> = {},
): Promise<StudentBody['student']> {
  const response = await request('/students', {
    method: 'POST',
    cookie,
    body: { fullName: 'Layla Haddad', ...body },
  });
  const data = (await response.json()) as StudentBody;
  return data.student;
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
  // Enrollments are not created here, so students can be removed first.
  await prisma.student.deleteMany();
  await prisma.adminUser.deleteMany();
});

afterAll(async () => {
  await app.close();
});

describe('student session protection', () => {
  it('refuses every student route without a session', async () => {
    const responses = await Promise.all([
      request('/students'),
      request('/students', { method: 'POST', body: { fullName: 'No Session' } }),
      request('/students/missing'),
      request('/students/missing', { method: 'PATCH', body: { phone: '1' } }),
      request('/students/missing/archive', { method: 'POST' }),
      request('/students/missing/restore', { method: 'POST' }),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
    }
  });
});

describe('creating a student', () => {
  it('stores the record and returns the public shape', async () => {
    const cookie = await signIn();

    const response = await request('/students', {
      method: 'POST',
      cookie,
      body: {
        fullName: '  Layla Haddad  ',
        birthDate: '2012-04-05',
        phone: ' +961 70 111 222 ',
        parentName: 'Rana Haddad',
        parentPhone: '+961 71 333 444',
        school: 'Saint Joseph',
        notes: '  Prefers Saturday mornings.  ',
      },
    });
    const body = (await response.json()) as StudentBody;

    expect(response.status).toBe(201);
    expect(body.student).toMatchObject({
      fullName: 'Layla Haddad',
      birthDate: '2012-04-05',
      phone: '+961 70 111 222',
      parentName: 'Rana Haddad',
      parentPhone: '+961 71 333 444',
      school: 'Saint Joseph',
      notes: 'Prefers Saturday mornings.',
      isArchived: false,
    });
  });

  it('stores empty optional fields as null', async () => {
    const cookie = await signIn();

    const student = await createStudent(cookie, {
      phone: '',
      parentName: '   ',
      birthDate: '',
    });

    expect(student.phone).toBeNull();
    expect(student.parentName).toBeNull();
    expect(student.birthDate).toBeNull();
  });

  it('validates the body', async () => {
    const cookie = await signIn();

    const missingName = await request('/students', {
      method: 'POST',
      cookie,
      body: { phone: '123' },
    });
    const unknownField = await request('/students', {
      method: 'POST',
      cookie,
      body: { fullName: 'Omar', isArchived: true },
    });
    const impossibleDate = await request('/students', {
      method: 'POST',
      cookie,
      body: { fullName: 'Omar', birthDate: '2026-02-31' },
    });
    const futureDate = await request('/students', {
      method: 'POST',
      cookie,
      body: {
        fullName: 'Omar',
        birthDate: new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10),
      },
    });

    expect(missingName.status).toBe(400);
    expect(unknownField.status).toBe(400);
    expect(impossibleDate.status).toBe(400);
    expect(futureDate.status).toBe(400);
  });
});

describe('listing and searching students', () => {
  it('shows active students by default and filters by search, status and page', async () => {
    const cookie = await signIn();

    await createStudent(cookie, { fullName: 'Layla Haddad', parentPhone: '+961 71 333 444' });
    await createStudent(cookie, { fullName: 'Adam Karam', school: 'IC' });
    const archived = await createStudent(cookie, { fullName: 'Ziad Nassar' });
    await request(`/students/${archived.id}/archive`, { method: 'POST', cookie });

    const active = (await (await request('/students', { cookie })).json()) as StudentListBody;
    const archivedList = (await (
      await request('/students?status=archived', { cookie })
    ).json()) as StudentListBody;
    const all = (await (
      await request('/students?status=all', { cookie })
    ).json()) as StudentListBody;
    const search = (await (
      await request('/students?search=layla', { cookie })
    ).json()) as StudentListBody;
    const parentPhone = (await (
      await request('/students?search=333%20444', { cookie })
    ).json()) as StudentListBody;
    const school = (await (
      await request('/students?search=ic', { cookie })
    ).json()) as StudentListBody;
    const firstPage = (await (
      await request('/students?page=1&pageSize=1', { cookie })
    ).json()) as StudentListBody;
    const secondPage = (await (
      await request('/students?page=2&pageSize=1', { cookie })
    ).json()) as StudentListBody;

    expect(active.total).toBe(2);
    expect(active.students.map((student) => student.fullName)).toEqual([
      'Adam Karam',
      'Layla Haddad',
    ]);
    expect(archivedList.total).toBe(1);
    expect(archivedList.students[0]?.fullName).toBe('Ziad Nassar');
    expect(all.total).toBe(3);
    expect(search.students.map((student) => student.fullName)).toEqual(['Layla Haddad']);
    expect(parentPhone.students.map((student) => student.fullName)).toEqual(['Layla Haddad']);
    expect(school.students.map((student) => student.fullName)).toEqual(['Adam Karam']);
    expect(firstPage).toMatchObject({ total: 2, page: 1, pageSize: 1 });
    expect(secondPage.students[0]?.fullName).toBe('Layla Haddad');
  });

  it('rejects an invalid status or page size', async () => {
    const cookie = await signIn();

    const status = await request('/students?status=deleted', { cookie });
    const pageSize = await request('/students?pageSize=500', { cookie });
    const page = await request('/students?page=0', { cookie });

    expect(status.status).toBe(400);
    expect(pageSize.status).toBe(400);
    expect(page.status).toBe(400);
  });
});

describe('reading and updating a student', () => {
  it('returns one profile and applies a partial patch', async () => {
    const cookie = await signIn();
    const student = await createStudent(cookie, {
      birthDate: '2012-04-05',
      phone: '+961 70 111 222',
      notes: 'Old note',
    });

    const read = await request(`/students/${student.id}`, { cookie });
    expect(read.status).toBe(200);

    const patch = await request(`/students/${student.id}`, {
      method: 'PATCH',
      cookie,
      body: { phone: '+961 76 999 888', birthDate: null, notes: '' },
    });
    const patched = (await patch.json()) as StudentBody;

    expect(patch.status).toBe(200);
    expect(patched.student.phone).toBe('+961 76 999 888');
    expect(patched.student.birthDate).toBeNull();
    expect(patched.student.notes).toBeNull();
    expect(patched.student.fullName).toBe('Layla Haddad');
  });

  it('returns 404 for an unknown id', async () => {
    const cookie = await signIn();

    const read = await request('/students/does-not-exist', { cookie });
    const patch = await request('/students/does-not-exist', {
      method: 'PATCH',
      cookie,
      body: { phone: '1' },
    });

    expect(read.status).toBe(404);
    expect(patch.status).toBe(404);
  });
});

describe('archiving and restoring', () => {
  it('hides an archived student and brings them back on restore', async () => {
    const cookie = await signIn();
    const student = await createStudent(cookie);

    const archived = await request(`/students/${student.id}/archive`, { method: 'POST', cookie });
    const archivedBody = (await archived.json()) as StudentBody;
    const afterArchive = (await (await request('/students', { cookie })).json()) as StudentListBody;

    expect(archived.status).toBe(200);
    expect(archivedBody.student.isArchived).toBe(true);
    expect(afterArchive.total).toBe(0);

    const restored = await request(`/students/${student.id}/restore`, { method: 'POST', cookie });
    const restoredBody = (await restored.json()) as StudentBody;
    const afterRestore = (await (await request('/students', { cookie })).json()) as StudentListBody;

    expect(restored.status).toBe(200);
    expect(restoredBody.student.isArchived).toBe(false);
    expect(afterRestore.total).toBe(1);
  });
});
