import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Student } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { StudentsService, toStudentSummary } from './students.service';

const NOW = new Date('2026-12-13T09:30:00.000Z');

function createStudent(overrides: Partial<Student> = {}): Student {
  return {
    id: 'student_1',
    fullName: 'Layla Haddad',
    birthDate: new Date('2012-04-05T00:00:00.000Z'),
    phone: '+961 70 111 222',
    parentName: 'Rana Haddad',
    parentPhone: '+961 71 333 444',
    school: 'Saint Joseph',
    notes: 'Prefers Saturday mornings.',
    isArchived: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function createPrisma() {
  const prisma = {
    $transaction: vi.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
    student: {
      count: vi.fn(async () => 1),
      findMany: vi.fn(async () => [createStudent()]),
      findUnique: vi.fn(async (_args: unknown): Promise<{ id: string } | null> => ({
        id: 'student_1',
      })),
      create: vi.fn(async () => createStudent()),
      update: vi.fn(async () => createStudent()),
    },
  };

  return prisma;
}

type PrismaMock = ReturnType<typeof createPrisma>;

function createService(prisma: PrismaMock): StudentsService {
  return new StudentsService(prisma as unknown as PrismaService);
}

describe('toStudentSummary', () => {
  it('sends the date part for birthDate and full ISO instants for timestamps', () => {
    const summary = toStudentSummary(createStudent());

    expect(summary.birthDate).toBe('2012-04-05');
    expect(summary.createdAt).toBe(NOW.toISOString());
    expect(summary.updatedAt).toBe(NOW.toISOString());
  });

  it('keeps a missing birth date null', () => {
    expect(toStudentSummary(createStudent({ birthDate: null })).birthDate).toBeNull();
  });
});

describe('StudentsService.list', () => {
  it('defaults to active students on the first page', async () => {
    const prisma = createPrisma();
    const service = createService(prisma);

    const result = await service.list({});

    expect(prisma.student.count).toHaveBeenCalledWith({ where: { isArchived: false } });
    expect(prisma.student.findMany).toHaveBeenCalledWith({
      where: { isArchived: false },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      skip: 0,
      take: 20,
    });
    expect(result).toMatchObject({ total: 1, page: 1, pageSize: 20 });
    expect(result.students[0]?.fullName).toBe('Layla Haddad');
  });

  it('searches the name, phones, parent and school case-insensitively', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ search: '  Haddad  ', status: 'archived' });

    expect(prisma.student.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          isArchived: true,
          OR: [
            { fullName: { contains: 'Haddad', mode: 'insensitive' } },
            { phone: { contains: 'Haddad', mode: 'insensitive' } },
            { parentName: { contains: 'Haddad', mode: 'insensitive' } },
            { parentPhone: { contains: 'Haddad', mode: 'insensitive' } },
            { school: { contains: 'Haddad', mode: 'insensitive' } },
          ],
        },
      }),
    );
  });

  it('returns both archived and active records for the all filter', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ status: 'all' });

    expect(prisma.student.count).toHaveBeenCalledWith({ where: {} });
    expect(prisma.student.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {}, skip: 0 }),
    );
  });

  it('applies the page offset with the requested size', async () => {
    const prisma = createPrisma();

    await createService(prisma).list({ page: 3, pageSize: 50 });

    expect(prisma.student.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 100, take: 50 }),
    );
  });
});

describe('StudentsService.get', () => {
  it('returns one student', async () => {
    const prisma = createPrisma();
    prisma.student.findUnique.mockResolvedValueOnce(createStudent());

    const student = await createService(prisma).get('student_1');

    expect(student.id).toBe('student_1');
  });

  it('throws when the student does not exist', async () => {
    const prisma = createPrisma();
    prisma.student.findUnique.mockResolvedValueOnce(null);

    await expect(createService(prisma).get('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('StudentsService.create', () => {
  let prisma: PrismaMock;

  beforeEach(() => {
    prisma = createPrisma();
  });

  it('normalizes text and stores a date-only birth date', async () => {
    await createService(prisma).create({
      fullName: '  Layla Haddad  ',
      birthDate: '2012-04-05',
      phone: '  +961 70 111 222 ',
      parentName: '   ',
      parentPhone: '',
      school: ' Saint Joseph ',
      notes: '  ',
    });

    expect(prisma.student.create).toHaveBeenCalledWith({
      data: {
        fullName: 'Layla Haddad',
        birthDate: new Date('2012-04-05T00:00:00.000Z'),
        phone: '+961 70 111 222',
        parentName: null,
        parentPhone: null,
        school: 'Saint Joseph',
        notes: null,
      },
    });
  });

  it('stores null for every omitted optional field', async () => {
    await createService(prisma).create({ fullName: 'Omar' });

    expect(prisma.student.create).toHaveBeenCalledWith({
      data: {
        fullName: 'Omar',
        birthDate: null,
        phone: null,
        parentName: null,
        parentPhone: null,
        school: null,
        notes: null,
      },
    });
  });

  it('rejects an impossible calendar date', async () => {
    await expect(
      createService(prisma).create({ fullName: 'Omar', birthDate: '2026-02-31' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.student.create).not.toHaveBeenCalled();
  });

  it('rejects a future birth date', async () => {
    const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    await expect(
      createService(prisma).create({ fullName: 'Omar', birthDate: tomorrow }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('StudentsService.update', () => {
  it('only changes the fields that were sent', async () => {
    const prisma = createPrisma();

    await createService(prisma).update('student_1', { phone: ' 123 ', school: '' });

    expect(prisma.student.update).toHaveBeenCalledWith({
      where: { id: 'student_1' },
      data: { phone: '123', school: null },
    });
  });

  it('clears optional values when null is sent', async () => {
    const prisma = createPrisma();

    await createService(prisma).update('student_1', { birthDate: null, notes: null });

    expect(prisma.student.update).toHaveBeenCalledWith({
      where: { id: 'student_1' },
      data: { birthDate: null, notes: null },
    });
  });

  it('rejects an impossible date without writing', async () => {
    const prisma = createPrisma();

    await expect(
      createService(prisma).update('student_1', { birthDate: '2026-13-01' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.student.update).not.toHaveBeenCalled();
  });

  it('throws when the student does not exist', async () => {
    const prisma = createPrisma();
    prisma.student.findUnique.mockResolvedValueOnce(null);

    await expect(createService(prisma).update('missing', { phone: '1' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('StudentsService.setArchived', () => {
  it('archives and restores the same record', async () => {
    const prisma = createPrisma();
    const service = createService(prisma);

    await service.setArchived('student_1', true);
    expect(prisma.student.update).toHaveBeenLastCalledWith({
      where: { id: 'student_1' },
      data: { isArchived: true },
    });

    await service.setArchived('student_1', false);
    expect(prisma.student.update).toHaveBeenLastCalledWith({
      where: { id: 'student_1' },
      data: { isArchived: false },
    });
  });

  it('throws for an unknown student', async () => {
    const prisma = createPrisma();
    prisma.student.findUnique.mockResolvedValueOnce(null);

    await expect(createService(prisma).setArchived('missing', true)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
