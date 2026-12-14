import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma, type GradeLevel } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { GradesService, toGradeSummary } from './grades.service';

const NOW = new Date('2026-12-16T09:30:00.000Z');

function createGrade(overrides: Partial<GradeLevel> = {}): GradeLevel {
  return {
    id: 'grade_1',
    name: 'Grade 3',
    rate: new Prisma.Decimal('1.200'),
    sortOrder: 6,
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function createPrisma() {
  const prisma = {
    $transaction: vi.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
    gradeLevel: {
      count: vi.fn(async () => 1),
      findMany: vi.fn(async () => [createGrade()]),
      findUnique: vi.fn(async (_args: unknown): Promise<GradeLevel | null> => createGrade()),
      findFirst: vi.fn(async (_args: unknown): Promise<{ id: string } | null> => null),
      create: vi.fn(async () => createGrade()),
      update: vi.fn(async () => createGrade()),
    },
  };

  return prisma;
}

type PrismaMock = ReturnType<typeof createPrisma>;

function createService(prisma: PrismaMock): GradesService {
  return new GradesService(prisma as unknown as PrismaService);
}

function duplicateError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('duplicate', {
    code: 'P2002',
    clientVersion: 'test',
  });
}

describe('toGradeSummary', () => {
  it('converts the decimal rate and keeps the display order and timestamps', () => {
    const summary = toGradeSummary(createGrade());

    expect(summary.rate).toBe(1.2);
    expect(summary.sortOrder).toBe(6);
    expect(summary.isActive).toBe(true);
    expect(summary.createdAt).toBe(NOW.toISOString());
    expect(summary.updatedAt).toBe(NOW.toISOString());
  });
});

describe('GradesService.list', () => {
  it('defaults to active grades in display order on the first page', async () => {
    const prisma = createPrisma();

    const result = await createService(prisma).list({});

    expect(prisma.gradeLevel.count).toHaveBeenCalledWith({ where: { isActive: true } });
    expect(prisma.gradeLevel.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
      skip: 0,
      take: 20,
    });
    expect(result).toMatchObject({ total: 1, page: 1, pageSize: 20 });
    expect(result.grades[0]?.name).toBe('Grade 3');
  });

  it('searches the name case-insensitively within the status filter', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ search: '  grade  ', status: 'inactive' });

    expect(prisma.gradeLevel.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          isActive: false,
          name: { contains: 'grade', mode: 'insensitive' },
        },
      }),
    );
  });

  it('returns both active and inactive records for the all filter', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ status: 'all' });

    expect(prisma.gradeLevel.count).toHaveBeenCalledWith({ where: {} });
    expect(prisma.gradeLevel.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {}, skip: 0 }),
    );
  });

  it('applies the page offset with the requested size', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ page: 3, pageSize: 50 });

    expect(prisma.gradeLevel.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 100, take: 50 }),
    );
  });
});

describe('GradesService.get', () => {
  it('returns one grade', async () => {
    const prisma = createPrisma();

    const grade = await createService(prisma).get('grade_1');

    expect(grade.id).toBe('grade_1');
  });

  it('throws when the grade does not exist', async () => {
    const prisma = createPrisma();
    prisma.gradeLevel.findUnique.mockResolvedValueOnce(null);

    await expect(createService(prisma).get('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('GradesService.create', () => {
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrisma();
  });

  it('trims the name, converts the rate and defaults the order and active flag', async () => {
    await createService(prisma).create({ name: '  Grade 4  ', rate: 1.25 });

    expect(prisma.gradeLevel.findFirst).toHaveBeenCalledWith({
      where: { name: { equals: 'Grade 4', mode: 'insensitive' } },
      select: { id: true },
    });
    expect(prisma.gradeLevel.create).toHaveBeenCalledWith({
      data: {
        name: 'Grade 4',
        rate: new Prisma.Decimal('1.25'),
        sortOrder: 0,
        isActive: true,
      },
    });
  });

  it('keeps an explicit order and inactive flag', async () => {
    await createService(prisma).create({ name: 'KG1', rate: 1, sortOrder: 1, isActive: false });

    expect(prisma.gradeLevel.create).toHaveBeenCalledWith({
      data: {
        name: 'KG1',
        rate: new Prisma.Decimal('1'),
        sortOrder: 1,
        isActive: false,
      },
    });
  });

  it('rejects a name that already exists, ignoring case', async () => {
    prisma.gradeLevel.findFirst.mockResolvedValueOnce({ id: 'grade_2' });

    await expect(
      createService(prisma).create({ name: 'grade 3', rate: 1.2 }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.gradeLevel.create).not.toHaveBeenCalled();
  });

  it('maps a unique violation from a racing create to a conflict', async () => {
    prisma.gradeLevel.create.mockRejectedValueOnce(duplicateError());

    await expect(
      createService(prisma).create({ name: 'Grade 3', rate: 1.2 }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('GradesService.update', () => {
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrisma();
  });

  it('only changes the fields that were sent', async () => {
    await createService(prisma).update('grade_1', { rate: 1.5 });

    expect(prisma.gradeLevel.update).toHaveBeenCalledWith({
      where: { id: 'grade_1' },
      data: { rate: new Prisma.Decimal('1.5') },
    });
  });

  it('skips the name check when the name is unchanged', async () => {
    await createService(prisma).update('grade_1', { name: ' Grade 3 ', sortOrder: 7 });

    expect(prisma.gradeLevel.findFirst).not.toHaveBeenCalled();
    expect(prisma.gradeLevel.update).toHaveBeenCalledWith({
      where: { id: 'grade_1' },
      data: { name: 'Grade 3', sortOrder: 7 },
    });
  });

  it('checks a new name against the other grades', async () => {
    await createService(prisma).update('grade_1', { name: 'Grade 5' });

    expect(prisma.gradeLevel.findFirst).toHaveBeenCalledWith({
      where: {
        name: { equals: 'Grade 5', mode: 'insensitive' },
        id: { not: 'grade_1' },
      },
      select: { id: true },
    });
  });

  it('rejects a rename that clashes with another grade', async () => {
    prisma.gradeLevel.findFirst.mockResolvedValueOnce({ id: 'grade_2' });

    await expect(
      createService(prisma).update('grade_1', { name: 'Grade 2' }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.gradeLevel.update).not.toHaveBeenCalled();
  });

  it('maps a unique violation from a racing rename to a conflict', async () => {
    prisma.gradeLevel.update.mockRejectedValueOnce(duplicateError());

    await expect(
      createService(prisma).update('grade_1', { name: 'Grade 2' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('throws when the grade does not exist', async () => {
    prisma.gradeLevel.findUnique.mockResolvedValueOnce(null);

    await expect(createService(prisma).update('missing', { sortOrder: 1 })).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.gradeLevel.update).not.toHaveBeenCalled();
  });
});
