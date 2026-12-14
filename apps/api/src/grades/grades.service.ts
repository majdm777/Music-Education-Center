import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { GRADE_DEFAULT_PAGE_SIZE, type GradeListResponse, type GradeSummary } from '@mec/shared';
import { Prisma, type GradeLevel } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateGradeDto } from './dto/create-grade.dto';
import type { ListGradesQueryDto } from './dto/list-grades-query.dto';
import type { UpdateGradeDto } from './dto/update-grade.dto';

export function toGradeSummary(grade: GradeLevel): GradeSummary {
  return {
    id: grade.id,
    name: grade.name,
    // Decimal(6, 3) values at or below the DTO cap are exact enough as numbers.
    rate: Number(grade.rate),
    sortOrder: grade.sortOrder,
    isActive: grade.isActive,
    createdAt: grade.createdAt.toISOString(),
    updatedAt: grade.updatedAt.toISOString(),
  };
}

/** Converts an already-validated rate to the database decimal type. */
function toDecimal(value: number): Prisma.Decimal {
  // Going through the decimal string avoids carrying a binary float into the
  // database representation.
  return new Prisma.Decimal(value.toString());
}

function statusWhere(status: GradeStatusFilter): Prisma.GradeLevelWhereInput {
  if (status === 'active') {
    return { isActive: true };
  }
  if (status === 'inactive') {
    return { isActive: false };
  }
  return {};
}

type GradeStatusFilter = NonNullable<ListGradesQueryDto['status']>;

const DUPLICATE_NAME = 'A grade with this name already exists.';

/**
 * The name check gives a friendly message before writing, but two requests can
 * still race past it. The database enforces the same rule (including case) with
 * the `GradeLevel_name_ci_key` index, so a unique violation is mapped to 409.
 */
function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Injectable()
export class GradesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListGradesQueryDto): Promise<GradeListResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? GRADE_DEFAULT_PAGE_SIZE;
    const search = query.search?.trim();
    const where: Prisma.GradeLevelWhereInput = {
      ...statusWhere(query.status ?? 'active'),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };

    const [total, grades] = await this.prisma.$transaction([
      this.prisma.gradeLevel.count({ where }),
      this.prisma.gradeLevel.findMany({
        where,
        // sortOrder is the admin's intended display order (KG1 first), so it
        // comes before the name and stays stable while paginating.
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      grades: grades.map(toGradeSummary),
      total,
      page,
      pageSize,
    };
  }

  async get(id: string): Promise<GradeSummary> {
    return toGradeSummary(await this.findOrThrow(id));
  }

  async create(dto: CreateGradeDto): Promise<GradeSummary> {
    const name = dto.name.trim();
    await this.ensureNameAvailable(name);

    try {
      const grade = await this.prisma.gradeLevel.create({
        data: {
          name,
          rate: toDecimal(dto.rate),
          sortOrder: dto.sortOrder ?? 0,
          isActive: dto.isActive ?? true,
        },
      });

      return toGradeSummary(grade);
    } catch (error) {
      throw isUniqueViolation(error) ? new ConflictException(DUPLICATE_NAME) : error;
    }
  }

  async update(id: string, dto: UpdateGradeDto): Promise<GradeSummary> {
    const existing = await this.findOrThrow(id);
    const name = dto.name !== undefined ? dto.name.trim() : existing.name;

    if (name !== existing.name) {
      await this.ensureNameAvailable(name, existing.id);
    }

    const data: Prisma.GradeLevelUpdateInput = {};
    if (dto.name !== undefined) {
      data.name = name;
    }
    if (dto.rate !== undefined) {
      data.rate = toDecimal(dto.rate);
    }
    if (dto.sortOrder !== undefined) {
      data.sortOrder = dto.sortOrder;
    }
    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    try {
      const grade = await this.prisma.gradeLevel.update({ where: { id }, data });
      return toGradeSummary(grade);
    } catch (error) {
      throw isUniqueViolation(error) ? new ConflictException(DUPLICATE_NAME) : error;
    }
  }

  private async findOrThrow(id: string): Promise<GradeLevel> {
    const grade = await this.prisma.gradeLevel.findUnique({ where: { id } });
    if (!grade) {
      throw new NotFoundException('Grade level not found.');
    }
    return grade;
  }

  private async ensureNameAvailable(name: string, excludeId?: string): Promise<void> {
    // "Grade 3" and "grade 3" would be the same grade to the admin, so the
    // check ignores case. The database index does the same for racing requests.
    const clash = await this.prisma.gradeLevel.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (clash) {
      throw new ConflictException(DUPLICATE_NAME);
    }
  }
}
