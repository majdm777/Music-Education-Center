import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  STUDENT_DEFAULT_PAGE_SIZE,
  type StudentListResponse,
  type StudentSummary,
} from '@mec/shared';
import type { Prisma, Student } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateStudentDto } from './dto/create-student.dto';
import type { ListStudentsQueryDto } from './dto/list-students-query.dto';
import type { UpdateStudentDto } from './dto/update-student.dto';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** A `@db.Date` column comes back at UTC midnight; the API sends the date part. */
function toDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function toStudentSummary(student: Student): StudentSummary {
  return {
    id: student.id,
    fullName: student.fullName,
    birthDate: student.birthDate ? toDateOnly(student.birthDate) : null,
    phone: student.phone,
    parentName: student.parentName,
    parentPhone: student.parentPhone,
    school: student.school,
    notes: student.notes,
    isArchived: student.isArchived,
    createdAt: student.createdAt.toISOString(),
    updatedAt: student.updatedAt.toISOString(),
  };
}

/**
 * Converts a `YYYY-MM-DD` value to a UTC date for the `@db.Date` column. The
 * round-trip check rejects impossible days such as 31 February, and a birth
 * date in the future is treated as a data-entry mistake.
 */
function parseBirthDate(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || toDateOnly(date) !== value) {
    throw new BadRequestException('birthDate must be a valid calendar date.');
  }

  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (date.getTime() > todayUtc + MS_PER_DAY - 1) {
    throw new BadRequestException('birthDate cannot be in the future.');
  }

  return date;
}

/** Empty optional text is stored as null; omitted text stays omitted. */
function optionalText(value: string | null | undefined): string | null | undefined {
  if (value === undefined || value === null) {
    return value;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function statusWhere(status: StudentListQueryStatus): Prisma.StudentWhereInput {
  if (status === 'active') {
    return { isArchived: false };
  }
  if (status === 'archived') {
    return { isArchived: true };
  }
  return {};
}

type StudentListQueryStatus = NonNullable<ListStudentsQueryDto['status']>;

@Injectable()
export class StudentsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListStudentsQueryDto): Promise<StudentListResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? STUDENT_DEFAULT_PAGE_SIZE;
    const search = query.search?.trim();
    const where: Prisma.StudentWhereInput = {
      ...statusWhere(query.status ?? 'active'),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { parentName: { contains: search, mode: 'insensitive' } },
              { parentPhone: { contains: search, mode: 'insensitive' } },
              { school: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, students] = await this.prisma.$transaction([
      this.prisma.student.count({ where }),
      this.prisma.student.findMany({
        where,
        orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      students: students.map(toStudentSummary),
      total,
      page,
      pageSize,
    };
  }

  async get(id: string): Promise<StudentSummary> {
    const student = await this.prisma.student.findUnique({ where: { id } });
    if (!student) {
      throw new NotFoundException('Student not found.');
    }
    return toStudentSummary(student);
  }

  async create(dto: CreateStudentDto): Promise<StudentSummary> {
    const student = await this.prisma.student.create({
      data: {
        fullName: dto.fullName.trim(),
        birthDate: dto.birthDate ? parseBirthDate(dto.birthDate) : null,
        phone: optionalText(dto.phone) ?? null,
        parentName: optionalText(dto.parentName) ?? null,
        parentPhone: optionalText(dto.parentPhone) ?? null,
        school: optionalText(dto.school) ?? null,
        notes: optionalText(dto.notes) ?? null,
      },
    });

    return toStudentSummary(student);
  }

  async update(id: string, dto: UpdateStudentDto): Promise<StudentSummary> {
    await this.ensureExists(id);

    const data: Prisma.StudentUpdateInput = {};
    if (dto.fullName !== undefined) {
      data.fullName = dto.fullName.trim();
    }
    if (dto.birthDate !== undefined) {
      data.birthDate = dto.birthDate === null ? null : parseBirthDate(dto.birthDate);
    }
    if (dto.phone !== undefined) {
      data.phone = optionalText(dto.phone) ?? null;
    }
    if (dto.parentName !== undefined) {
      data.parentName = optionalText(dto.parentName) ?? null;
    }
    if (dto.parentPhone !== undefined) {
      data.parentPhone = optionalText(dto.parentPhone) ?? null;
    }
    if (dto.school !== undefined) {
      data.school = optionalText(dto.school) ?? null;
    }
    if (dto.notes !== undefined) {
      data.notes = optionalText(dto.notes) ?? null;
    }

    const student = await this.prisma.student.update({ where: { id }, data });
    return toStudentSummary(student);
  }

  /** Archive and restore are idempotent: the record is kept either way. */
  async setArchived(id: string, isArchived: boolean): Promise<StudentSummary> {
    await this.ensureExists(id);

    const student = await this.prisma.student.update({
      where: { id },
      data: { isArchived },
    });
    return toStudentSummary(student);
  }

  private async ensureExists(id: string): Promise<void> {
    const student = await this.prisma.student.findUnique({ where: { id }, select: { id: true } });
    if (!student) {
      throw new NotFoundException('Student not found.');
    }
  }
}
