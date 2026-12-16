import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EXPENSE_DEFAULT_PAGE_SIZE,
  usdFromAmount,
  type ExpenseListResponse,
  type ExpenseSummary,
} from '@mec/shared';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateExpenseDto } from './dto/create-expense.dto';
import type { ListExpensesQueryDto } from './dto/list-expenses-query.dto';
import type { UpdateExpenseDto } from './dto/update-expense.dto';

const INVALID_DATE = 'Date must be a real calendar date (YYYY-MM-DD).';
const VOIDED = 'This expense is already voided.';
const EDIT_VOIDED = 'A voided expense cannot be edited.';

type ExpenseWithTeacher = Prisma.ExpenseGetPayload<{
  include: { teacher: { select: { fullName: true } } };
}>;

function toDateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function parseDateOnly(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || toDateOnly(date) !== value) {
    throw new BadRequestException(INVALID_DATE);
  }
  return date;
}

function toDecimal(value: number): Prisma.Decimal {
  return new Prisma.Decimal(value.toString());
}

function amountUsd(amount: number, currency: 'USD' | 'LBP', lbpPerUsd: number): Prisma.Decimal {
  return new Prisma.Decimal(usdFromAmount(amount, currency, lbpPerUsd).toFixed(2));
}

function isForeignKeyViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003';
}

function toExpenseSummary(expense: ExpenseWithTeacher): ExpenseSummary {
  return {
    id: expense.id,
    category: expense.category,
    description: expense.description,
    date: toDateOnly(expense.date),
    teacherId: expense.teacherId,
    teacherName: expense.teacher?.fullName ?? null,
    notes: expense.notes,
    amount: Number(expense.amount),
    currency: expense.currency,
    lbpPerUsd: Number(expense.lbpPerUsd),
    amountUsd: Number(expense.amountUsd),
    voidedAt: expense.voidedAt?.toISOString() ?? null,
    createdAt: expense.createdAt.toISOString(),
    updatedAt: expense.updatedAt.toISOString(),
  };
}

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListExpensesQueryDto): Promise<ExpenseListResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? EXPENSE_DEFAULT_PAGE_SIZE;
    const status = query.status ?? 'active';

    const where: Prisma.ExpenseWhereInput = {
      ...(status === 'active' ? { voidedAt: null } : {}),
      ...(status === 'voided' ? { voidedAt: { not: null } } : {}),
      ...(query.category ? { category: query.category } : {}),
    };

    const [total, expenses] = await this.prisma.$transaction([
      this.prisma.expense.count({ where }),
      this.prisma.expense.findMany({
        where,
        include: { teacher: { select: { fullName: true } } },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return { expenses: expenses.map(toExpenseSummary), total, page, pageSize };
  }

  async get(id: string): Promise<ExpenseSummary> {
    return toExpenseSummary(await this.findOrThrow(id));
  }

  async create(dto: CreateExpenseDto): Promise<ExpenseSummary> {
    const description = dto.description.trim();
    if (!description) {
      throw new BadRequestException('Description is required.');
    }
    const date = parseDateOnly(dto.date);

    try {
      const expense = await this.prisma.expense.create({
        data: {
          category: dto.category,
          description,
          date,
          teacherId: dto.teacherId ?? null,
          notes: this.cleanNotes(dto.notes),
          amount: toDecimal(dto.amount),
          currency: dto.currency,
          lbpPerUsd: toDecimal(dto.lbpPerUsd),
          amountUsd: amountUsd(dto.amount, dto.currency, dto.lbpPerUsd),
        },
        include: { teacher: { select: { fullName: true } } },
      });

      return toExpenseSummary(expense);
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new BadRequestException('Teacher not found.');
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateExpenseDto): Promise<ExpenseSummary> {
    const existing = await this.findOrThrow(id);
    if (existing.voidedAt) {
      throw new ConflictException(EDIT_VOIDED);
    }

    const nextAmount = dto.amount ?? Number(existing.amount);
    const nextCurrency = dto.currency ?? existing.currency;
    const nextRate = dto.lbpPerUsd ?? Number(existing.lbpPerUsd);

    const data: Prisma.ExpenseUpdateInput = {};
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.description !== undefined) {
      const description = dto.description.trim();
      if (!description) throw new BadRequestException('Description is required.');
      data.description = description;
    }
    if (dto.date !== undefined) data.date = parseDateOnly(dto.date);
    if (dto.teacherId !== undefined) {
      data.teacher = dto.teacherId ? { connect: { id: dto.teacherId } } : { disconnect: true };
    }
    if (dto.notes !== undefined) data.notes = this.cleanNotes(dto.notes);
    if (dto.amount !== undefined) data.amount = toDecimal(dto.amount);
    if (dto.currency !== undefined) data.currency = dto.currency;
    if (dto.lbpPerUsd !== undefined) data.lbpPerUsd = toDecimal(dto.lbpPerUsd);
    if (dto.amount !== undefined || dto.currency !== undefined || dto.lbpPerUsd !== undefined) {
      data.amountUsd = amountUsd(nextAmount, nextCurrency, nextRate);
    }

    try {
      const expense = await this.prisma.expense.update({
        where: { id },
        data,
        include: { teacher: { select: { fullName: true } } },
      });

      return toExpenseSummary(expense);
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new BadRequestException('Teacher not found.');
      }
      throw error;
    }
  }

  async void(id: string): Promise<ExpenseSummary> {
    const existing = await this.findOrThrow(id);
    if (existing.voidedAt) {
      throw new ConflictException(VOIDED);
    }

    const expense = await this.prisma.expense.update({
      where: { id },
      data: { voidedAt: new Date() },
      include: { teacher: { select: { fullName: true } } },
    });

    return toExpenseSummary(expense);
  }

  private cleanNotes(value: string | null | undefined): string | null {
    if (value === undefined || value === null) return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private async findOrThrow(id: string): Promise<ExpenseWithTeacher> {
    const expense = await this.prisma.expense.findUnique({
      where: { id },
      include: { teacher: { select: { fullName: true } } },
    });
    if (!expense) {
      throw new NotFoundException('Expense not found.');
    }
    return expense;
  }
}
