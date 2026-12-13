import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  SUBJECT_DEFAULT_PAGE_SIZE,
  type SubjectListResponse,
  type SubjectSummary,
} from '@mec/shared';
import { Prisma, type Subject } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateSubjectDto } from './dto/create-subject.dto';
import type { ListSubjectsQueryDto } from './dto/list-subjects-query.dto';
import type { UpdateSubjectDto } from './dto/update-subject.dto';

export function toSubjectSummary(subject: Subject): SubjectSummary {
  return {
    id: subject.id,
    name: subject.name,
    type: subject.type,
    // Decimal(12, 2) values at or below the DTO cap are exact as numbers.
    groupPrice: Number(subject.groupPrice),
    oneOnOnePrice: Number(subject.oneOnOnePrice),
    monthlySessions: subject.monthlySessions,
    groupMinutes: subject.groupMinutes,
    oneOnOneMinutes: subject.oneOnOneMinutes,
    isActive: subject.isActive,
    createdAt: subject.createdAt.toISOString(),
    updatedAt: subject.updatedAt.toISOString(),
  };
}

/** Converts an already-validated price to the database decimal type. */
function toDecimal(value: number): Prisma.Decimal {
  // Going through the decimal string avoids carrying a binary float into the
  // database representation.
  return new Prisma.Decimal(value.toString());
}

@Injectable()
export class SubjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListSubjectsQueryDto): Promise<SubjectListResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? SUBJECT_DEFAULT_PAGE_SIZE;
    const search = query.search?.trim();
    const type = query.type ?? 'all';
    const where: Prisma.SubjectWhereInput = {
      ...(type === 'all' ? {} : { type }),
      ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
    };

    const [total, subjects] = await this.prisma.$transaction([
      this.prisma.subject.count({ where }),
      this.prisma.subject.findMany({
        where,
        // Active subjects first, then alphabetical, so the price book stays
        // stable while paginating.
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      subjects: subjects.map(toSubjectSummary),
      total,
      page,
      pageSize,
    };
  }

  async get(id: string): Promise<SubjectSummary> {
    return toSubjectSummary(await this.findOrThrow(id));
  }

  async create(dto: CreateSubjectDto): Promise<SubjectSummary> {
    if (dto.groupPrice === undefined || dto.oneOnOnePrice === undefined) {
      throw new BadRequestException('Both the group and one-on-one prices are required.');
    }

    const name = dto.name.trim();
    const groupPrice = toDecimal(dto.groupPrice);
    const oneOnOnePrice = toDecimal(dto.oneOnOnePrice);
    this.ensurePriceOrder(groupPrice, oneOnOnePrice);
    await this.ensureNameAvailable(name, dto.type);

    const subject = await this.prisma.subject.create({
      data: {
        name,
        type: dto.type,
        groupPrice,
        oneOnOnePrice,
        // The database only accepts a session allowance for music subjects.
        monthlySessions: dto.type === 'EDUCATION' ? null : (dto.monthlySessions ?? null),
        groupMinutes: dto.groupMinutes ?? null,
        oneOnOneMinutes: dto.oneOnOneMinutes ?? null,
        isActive: dto.isActive ?? true,
      },
    });

    return toSubjectSummary(subject);
  }

  async update(id: string, dto: UpdateSubjectDto): Promise<SubjectSummary> {
    const existing = await this.findOrThrow(id);
    const name = dto.name !== undefined ? dto.name.trim() : existing.name;
    const type = dto.type ?? existing.type;
    const groupPrice =
      dto.groupPrice !== undefined ? toDecimal(dto.groupPrice) : existing.groupPrice;
    const oneOnOnePrice =
      dto.oneOnOnePrice !== undefined ? toDecimal(dto.oneOnOnePrice) : existing.oneOnOnePrice;
    this.ensurePriceOrder(groupPrice, oneOnOnePrice);

    if (name !== existing.name || type !== existing.type) {
      await this.ensureNameAvailable(name, type, existing.id);
    }

    const data: Prisma.SubjectUpdateInput = {};
    if (dto.name !== undefined) {
      data.name = name;
    }
    if (dto.type !== undefined) {
      data.type = type;
    }
    if (dto.groupPrice !== undefined) {
      data.groupPrice = groupPrice;
    }
    if (dto.oneOnOnePrice !== undefined) {
      data.oneOnOnePrice = oneOnOnePrice;
    }
    if (dto.type !== undefined || dto.monthlySessions !== undefined) {
      // Moving to education drops the allowance; music keeps its current one
      // unless the patch sends a new value or clears it.
      const requested =
        dto.monthlySessions !== undefined ? dto.monthlySessions : existing.monthlySessions;
      data.monthlySessions = type === 'EDUCATION' ? null : requested;
    }
    if (dto.groupMinutes !== undefined) {
      data.groupMinutes = dto.groupMinutes;
    }
    if (dto.oneOnOneMinutes !== undefined) {
      data.oneOnOneMinutes = dto.oneOnOneMinutes;
    }
    if (dto.isActive !== undefined) {
      data.isActive = dto.isActive;
    }

    const subject = await this.prisma.subject.update({ where: { id }, data });
    return toSubjectSummary(subject);
  }

  private async findOrThrow(id: string): Promise<Subject> {
    const subject = await this.prisma.subject.findUnique({ where: { id } });
    if (!subject) {
      throw new NotFoundException('Subject not found.');
    }
    return subject;
  }

  private ensurePriceOrder(groupPrice: Prisma.Decimal, oneOnOnePrice: Prisma.Decimal): void {
    if (oneOnOnePrice.lessThan(groupPrice)) {
      throw new BadRequestException('The one-on-one price cannot be lower than the group price.');
    }
  }

  private async ensureNameAvailable(
    name: string,
    type: Subject['type'],
    excludeId?: string,
  ): Promise<void> {
    // The unique index is case-sensitive, but two prices for "Piano" and
    // "piano" would confuse the admin, so the check ignores case.
    const clash = await this.prisma.subject.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        type,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (clash) {
      throw new ConflictException('A subject with this name already exists for this type.');
    }
  }
}
