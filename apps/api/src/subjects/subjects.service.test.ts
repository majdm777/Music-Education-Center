import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma, type Subject } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { SubjectsService, toSubjectSummary } from './subjects.service';

const NOW = new Date('2026-12-15T09:30:00.000Z');

function createSubject(overrides: Partial<Subject> = {}): Subject {
  return {
    id: 'subject_1',
    name: 'Piano',
    type: 'MUSIC',
    groupPrice: new Prisma.Decimal('40.00'),
    oneOnOnePrice: new Prisma.Decimal('60.00'),
    monthlySessions: 4,
    groupMinutes: 45,
    oneOnOneMinutes: 30,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function createPrisma() {
  const prisma = {
    // The list uses the array form; the update path uses the callback form.
    $transaction: vi.fn(async (arg: unknown) => {
      if (typeof arg === 'function') {
        return (arg as (tx: typeof prisma) => Promise<unknown>)(prisma);
      }
      return Promise.all(arg as Promise<unknown>[]);
    }),
    // Row lock at the start of an update.
    $queryRaw: vi.fn(async (_query?: unknown) => [{ id: 'subject_1' }]),
    subject: {
      count: vi.fn(async () => 1),
      findMany: vi.fn(async () => [createSubject()]),
      findUnique: vi.fn(async (_args: unknown): Promise<Subject | null> => createSubject()),
      findUniqueOrThrow: vi.fn(async (_args: unknown): Promise<Subject> => createSubject()),
      findFirst: vi.fn(async (_args: unknown): Promise<{ id: string } | null> => null),
      create: vi.fn(async () => createSubject()),
      update: vi.fn(async () => createSubject()),
    },
    enrollment: {
      count: vi.fn(async () => 0),
    },
  };

  return prisma;
}

type PrismaMock = ReturnType<typeof createPrisma>;

function createService(prisma: PrismaMock): SubjectsService {
  return new SubjectsService(prisma as unknown as PrismaService);
}

describe('toSubjectSummary', () => {
  it('sends prices as numbers and timestamps as ISO instants', () => {
    const summary = toSubjectSummary(createSubject());

    expect(summary.groupPrice).toBe(40);
    expect(summary.oneOnOnePrice).toBe(60);
    expect(summary.monthlySessions).toBe(4);
    expect(summary.groupMinutes).toBe(45);
    expect(summary.oneOnOneMinutes).toBe(30);
    expect(summary.createdAt).toBe(NOW.toISOString());
    expect(summary.updatedAt).toBe(NOW.toISOString());
  });
});

describe('SubjectsService.list', () => {
  it('defaults to every type on the first page', async () => {
    const prisma = createPrisma();
    const service = createService(prisma);

    const result = await service.list({});

    expect(prisma.subject.count).toHaveBeenCalledWith({ where: {} });
    expect(prisma.subject.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }, { id: 'asc' }],
      skip: 0,
      take: 20,
    });
    expect(result).toMatchObject({ total: 1, page: 1, pageSize: 20 });
    expect(result.subjects[0]?.name).toBe('Piano');
  });

  it('searches the name case-insensitively and filters by type', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ search: '  piano  ', type: 'MUSIC' });

    expect(prisma.subject.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          type: 'MUSIC',
          name: { contains: 'piano', mode: 'insensitive' },
        },
      }),
    );
  });

  it('applies the page offset with the requested size', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ page: 3, pageSize: 50 });

    expect(prisma.subject.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 100, take: 50 }),
    );
  });
});

describe('SubjectsService.get', () => {
  it('returns one subject', async () => {
    const prisma = createPrisma();

    const subject = await createService(prisma).get('subject_1');

    expect(subject.id).toBe('subject_1');
  });

  it('throws when the subject does not exist', async () => {
    const prisma = createPrisma();
    prisma.subject.findUnique.mockResolvedValueOnce(null);

    await expect(createService(prisma).get('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('SubjectsService.create', () => {
  it('normalizes the name, stores decimals and defaults to active', async () => {
    const prisma = createPrisma();

    await createService(prisma).create({
      name: '  Piano  ',
      type: 'MUSIC',
      groupPrice: 40,
      oneOnOnePrice: 60,
      monthlySessions: 4,
      groupMinutes: 45,
    });

    expect(prisma.subject.create).toHaveBeenCalledWith({
      data: {
        name: 'Piano',
        type: 'MUSIC',
        groupPrice: new Prisma.Decimal('40'),
        oneOnOnePrice: new Prisma.Decimal('60'),
        monthlySessions: 4,
        groupMinutes: 45,
        oneOnOneMinutes: null,
        isActive: true,
      },
    });
  });

  it('drops the session allowance for an education subject', async () => {
    const prisma = createPrisma();

    await createService(prisma).create({
      name: 'Math',
      type: 'EDUCATION',
      groupPrice: 0,
      oneOnOnePrice: 0,
      monthlySessions: 8,
      isActive: false,
    });

    expect(prisma.subject.create).toHaveBeenCalledWith({
      data: {
        name: 'Math',
        type: 'EDUCATION',
        groupPrice: new Prisma.Decimal('0'),
        oneOnOnePrice: new Prisma.Decimal('0'),
        monthlySessions: null,
        groupMinutes: null,
        oneOnOneMinutes: null,
        isActive: false,
      },
    });
  });

  it('rejects a one-on-one price below the group price', async () => {
    const prisma = createPrisma();

    await expect(
      createService(prisma).create({
        name: 'Guitar',
        type: 'MUSIC',
        groupPrice: 50,
        oneOnOnePrice: 49.99,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.subject.create).not.toHaveBeenCalled();
  });

  it('rejects a name that already exists for the same type', async () => {
    const prisma = createPrisma();
    prisma.subject.findFirst.mockResolvedValueOnce({ id: 'subject_2' });

    await expect(
      createService(prisma).create({
        name: 'piano',
        type: 'MUSIC',
        groupPrice: 40,
        oneOnOnePrice: 60,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.subject.create).not.toHaveBeenCalled();
  });

  it('maps a unique violation from a racing create to a conflict', async () => {
    const prisma = createPrisma();
    prisma.subject.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      createService(prisma).create({
        name: 'Piano',
        type: 'MUSIC',
        groupPrice: 40,
        oneOnOnePrice: 60,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('SubjectsService.update', () => {
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrisma();
  });

  it('only changes the fields that were sent', async () => {
    await createService(prisma).update('subject_1', { groupMinutes: 50 });

    expect(prisma.subject.update).toHaveBeenCalledWith({
      where: { id: 'subject_1' },
      data: { groupMinutes: 50 },
    });
  });

  it('checks the new price against the stored one', async () => {
    await expect(
      createService(prisma).update('subject_1', { oneOnOnePrice: 39.99 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.subject.update).not.toHaveBeenCalled();

    await createService(prisma).update('subject_1', { oneOnOnePrice: 40 });
    expect(prisma.subject.update).toHaveBeenCalledWith({
      where: { id: 'subject_1' },
      data: { oneOnOnePrice: new Prisma.Decimal('40') },
    });
  });

  it('clears the session allowance when a subject becomes education', async () => {
    await createService(prisma).update('subject_1', { type: 'EDUCATION' });

    expect(prisma.enrollment.count).toHaveBeenCalledWith({ where: { subjectId: 'subject_1' } });
    expect(prisma.subject.update).toHaveBeenCalledWith({
      where: { id: 'subject_1' },
      data: { type: 'EDUCATION', monthlySessions: null },
    });
  });

  it('refuses a type change when the subject already has enrollments', async () => {
    prisma.enrollment.count.mockResolvedValueOnce(2);

    await expect(
      createService(prisma).update('subject_1', { type: 'EDUCATION' }),
    ).rejects.toMatchObject({ response: { code: 'SUBJECT_TYPE_LOCKED' } });
    expect(prisma.subject.update).not.toHaveBeenCalled();
  });

  it('skips the enrollment check when the type is unchanged', async () => {
    await createService(prisma).update('subject_1', { groupPrice: 45 });

    expect(prisma.enrollment.count).not.toHaveBeenCalled();
  });

  it('maps a unique violation on write to a conflict', async () => {
    prisma.subject.update.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(
      createService(prisma).update('subject_1', { name: 'Guitar' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('clears optional values and toggles the active flag', async () => {
    await createService(prisma).update('subject_1', {
      monthlySessions: null,
      groupMinutes: null,
      oneOnOneMinutes: null,
      isActive: false,
    });

    expect(prisma.subject.update).toHaveBeenCalledWith({
      where: { id: 'subject_1' },
      data: {
        monthlySessions: null,
        groupMinutes: null,
        oneOnOneMinutes: null,
        isActive: false,
      },
    });
  });

  it('rejects a rename that clashes with another subject of the same type', async () => {
    prisma.subject.findFirst.mockResolvedValueOnce({ id: 'subject_2' });

    await expect(
      createService(prisma).update('subject_1', { name: 'Guitar' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.subject.update).not.toHaveBeenCalled();
  });

  it('skips the name check when the name and type are unchanged', async () => {
    await createService(prisma).update('subject_1', { isActive: false });

    expect(prisma.subject.findFirst).not.toHaveBeenCalled();
  });

  it('throws when the subject does not exist', async () => {
    prisma.$queryRaw.mockResolvedValueOnce([]);

    await expect(
      createService(prisma).update('missing', { isActive: false }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
