import { Injectable, NotFoundException } from '@nestjs/common';
import {
  TEACHER_DEFAULT_PAGE_SIZE,
  type TeacherListResponse,
  type TeacherSummary,
} from '@mec/shared';
import type { Prisma, Teacher } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateTeacherDto } from './dto/create-teacher.dto';
import type { ListTeachersQueryDto } from './dto/list-teachers-query.dto';
import type { UpdateTeacherDto } from './dto/update-teacher.dto';

export function toTeacherSummary(teacher: Teacher): TeacherSummary {
  return {
    id: teacher.id,
    fullName: teacher.fullName,
    phone: teacher.phone,
    payNotes: teacher.payNotes,
    isActive: teacher.isActive,
    createdAt: teacher.createdAt.toISOString(),
    updatedAt: teacher.updatedAt.toISOString(),
  };
}

/** Empty optional text is stored as null; omitted text stays omitted. */
function optionalText(value: string | null | undefined): string | null | undefined {
  if (value === undefined || value === null) {
    return value;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function statusWhere(status: TeacherListQueryStatus): Prisma.TeacherWhereInput {
  if (status === 'active') {
    return { isActive: true };
  }
  if (status === 'inactive') {
    return { isActive: false };
  }
  return {};
}

type TeacherListQueryStatus = NonNullable<ListTeachersQueryDto['status']>;

@Injectable()
export class TeachersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListTeachersQueryDto): Promise<TeacherListResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? TEACHER_DEFAULT_PAGE_SIZE;
    const search = query.search?.trim();
    const where: Prisma.TeacherWhereInput = {
      ...statusWhere(query.status ?? 'active'),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { payNotes: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, teachers] = await this.prisma.$transaction([
      this.prisma.teacher.count({ where }),
      this.prisma.teacher.findMany({
        where,
        // Active teachers first, then alphabetical, so the all filter reads
        // sensibly and pagination stays stable.
        orderBy: [{ isActive: 'desc' }, { fullName: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      teachers: teachers.map(toTeacherSummary),
      total,
      page,
      pageSize,
    };
  }

  async get(id: string): Promise<TeacherSummary> {
    const teacher = await this.prisma.teacher.findUnique({ where: { id } });
    if (!teacher) {
      throw new NotFoundException('Teacher not found.');
    }
    return toTeacherSummary(teacher);
  }

  async create(dto: CreateTeacherDto): Promise<TeacherSummary> {
    const teacher = await this.prisma.teacher.create({
      data: {
        fullName: dto.fullName.trim(),
        phone: optionalText(dto.phone) ?? null,
        payNotes: optionalText(dto.payNotes) ?? null,
        isActive: dto.isActive ?? true,
      },
    });

    return toTeacherSummary(teacher);
  }

  async update(id: string, dto: UpdateTeacherDto): Promise<TeacherSummary> {
    await this.ensureExists(id);

    const data: Prisma.TeacherUpdateInput = {};
    if (dto.fullName !== undefined) {
      data.fullName = dto.fullName.trim();
    }
    if (dto.phone !== undefined) {
      data.phone = optionalText(dto.phone) ?? null;
    }
    if (dto.payNotes !== undefined) {
      data.payNotes = optionalText(dto.payNotes) ?? null;
    }
    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    const teacher = await this.prisma.teacher.update({ where: { id }, data });
    return toTeacherSummary(teacher);
  }

  private async ensureExists(id: string): Promise<void> {
    const teacher = await this.prisma.teacher.findUnique({ where: { id }, select: { id: true } });
    if (!teacher) {
      throw new NotFoundException('Teacher not found.');
    }
  }
}
