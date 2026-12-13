import { NotFoundException } from '@nestjs/common';
import type { Teacher } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { TeachersService, toTeacherSummary } from './teachers.service';

const NOW = new Date('2026-12-14T09:30:00.000Z');

function createTeacher(overrides: Partial<Teacher> = {}): Teacher {
  return {
    id: 'teacher_1',
    fullName: 'Nadia Khoury',
    phone: '+961 70 555 444',
    payNotes: '50% of each one-on-one lesson.',
    isActive: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function createPrisma() {
  const prisma = {
    $transaction: vi.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
    teacher: {
      count: vi.fn(async () => 1),
      findMany: vi.fn(async () => [createTeacher()]),
      findUnique: vi.fn(async (_args: unknown): Promise<{ id: string } | null> => ({
        id: 'teacher_1',
      })),
      create: vi.fn(async () => createTeacher()),
      update: vi.fn(async () => createTeacher()),
    },
  };

  return prisma;
}

type PrismaMock = ReturnType<typeof createPrisma>;

function createService(prisma: PrismaMock): TeachersService {
  return new TeachersService(prisma as unknown as PrismaService);
}

describe('toTeacherSummary', () => {
  it('keeps the pay notes and sends timestamps as ISO instants', () => {
    const summary = toTeacherSummary(createTeacher());

    expect(summary.payNotes).toBe('50% of each one-on-one lesson.');
    expect(summary.isActive).toBe(true);
    expect(summary.createdAt).toBe(NOW.toISOString());
    expect(summary.updatedAt).toBe(NOW.toISOString());
  });
});

describe('TeachersService.list', () => {
  it('defaults to active teachers on the first page', async () => {
    const prisma = createPrisma();
    const service = createService(prisma);

    const result = await service.list({});

    expect(prisma.teacher.count).toHaveBeenCalledWith({ where: { isActive: true } });
    expect(prisma.teacher.findMany).toHaveBeenCalledWith({
      where: { isActive: true },
      orderBy: [{ isActive: 'desc' }, { fullName: 'asc' }, { id: 'asc' }],
      skip: 0,
      take: 20,
    });
    expect(result).toMatchObject({ total: 1, page: 1, pageSize: 20 });
    expect(result.teachers[0]?.fullName).toBe('Nadia Khoury');
  });

  it('searches the name, phone and pay notes case-insensitively', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ search: '  Khoury  ', status: 'inactive' });

    expect(prisma.teacher.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          isActive: false,
          OR: [
            { fullName: { contains: 'Khoury', mode: 'insensitive' } },
            { phone: { contains: 'Khoury', mode: 'insensitive' } },
            { payNotes: { contains: 'Khoury', mode: 'insensitive' } },
          ],
        },
      }),
    );
  });

  it('returns both active and inactive records for the all filter', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ status: 'all' });

    expect(prisma.teacher.count).toHaveBeenCalledWith({ where: {} });
    expect(prisma.teacher.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {}, skip: 0 }),
    );
  });

  it('applies the page offset with the requested size', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ page: 3, pageSize: 50 });

    expect(prisma.teacher.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 100, take: 50 }),
    );
  });
});

describe('TeachersService.get', () => {
  it('returns one teacher', async () => {
    const prisma = createPrisma();
    prisma.teacher.findUnique.mockResolvedValueOnce(createTeacher());

    const teacher = await createService(prisma).get('teacher_1');

    expect(teacher.id).toBe('teacher_1');
  });

  it('throws when the teacher does not exist', async () => {
    const prisma = createPrisma();
    prisma.teacher.findUnique.mockResolvedValueOnce(null);

    await expect(createService(prisma).get('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('TeachersService.create', () => {
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrisma();
  });

  it('normalizes text and defaults the teacher to active', async () => {
    await createService(prisma).create({
      fullName: '  Nadia Khoury  ',
      phone: '  +961 70 555 444 ',
      payNotes: '  50% of each one-on-one lesson. ',
    });

    expect(prisma.teacher.create).toHaveBeenCalledWith({
      data: {
        fullName: 'Nadia Khoury',
        phone: '+961 70 555 444',
        payNotes: '50% of each one-on-one lesson.',
        isActive: true,
      },
    });
  });

  it('stores null for every omitted optional field and accepts an inactive teacher', async () => {
    await createService(prisma).create({ fullName: 'Omar', isActive: false });

    expect(prisma.teacher.create).toHaveBeenCalledWith({
      data: {
        fullName: 'Omar',
        phone: null,
        payNotes: null,
        isActive: false,
      },
    });
  });

  it('turns blank pay notes into null', async () => {
    await createService(prisma).create({ fullName: 'Omar', payNotes: '   ' });

    expect(prisma.teacher.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ payNotes: null }) }),
    );
  });
});

describe('TeachersService.update', () => {
  it('only changes the fields that were sent', async () => {
    const prisma = createPrisma();

    await createService(prisma).update('teacher_1', { phone: ' 123 ', payNotes: '' });

    expect(prisma.teacher.update).toHaveBeenCalledWith({
      where: { id: 'teacher_1' },
      data: { phone: '123', payNotes: null },
    });
  });

  it('clears optional values and toggles the active flag', async () => {
    const prisma = createPrisma();

    await createService(prisma).update('teacher_1', { phone: null, isActive: false });

    expect(prisma.teacher.update).toHaveBeenCalledWith({
      where: { id: 'teacher_1' },
      data: { phone: null, isActive: false },
    });
  });

  it('throws when the teacher does not exist', async () => {
    const prisma = createPrisma();
    prisma.teacher.findUnique.mockResolvedValueOnce(null);

    await expect(createService(prisma).update('missing', { phone: '1' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
