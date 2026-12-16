import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EXCHANGE_RATE_DEFAULT_PAGE_SIZE,
  type ExchangeRateListResponse,
  type ExchangeRateSummary,
} from '@mec/shared';
import { Prisma, type ExchangeRate } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';
import type { ListExchangeRatesQueryDto } from './dto/list-exchange-rates-query.dto';
import type { UpdateExchangeRateDto } from './dto/update-exchange-rate.dto';

const DUPLICATE_DATE = 'An exchange rate already exists for this date.';
const INVALID_DATE = 'Effective date must be a real calendar date (YYYY-MM-DD).';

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

export function toExchangeRateSummary(rate: ExchangeRate): ExchangeRateSummary {
  return {
    id: rate.id,
    lbpPerUsd: Number(rate.lbpPerUsd),
    effectiveDate: toDateOnly(rate.effectiveDate),
    createdAt: rate.createdAt.toISOString(),
    updatedAt: rate.updatedAt.toISOString(),
  };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

@Injectable()
export class ExchangeRatesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListExchangeRatesQueryDto): Promise<ExchangeRateListResponse> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? EXCHANGE_RATE_DEFAULT_PAGE_SIZE;

    const [total, rates] = await this.prisma.$transaction([
      this.prisma.exchangeRate.count(),
      this.prisma.exchangeRate.findMany({
        orderBy: [{ effectiveDate: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      rates: rates.map(toExchangeRateSummary),
      total,
      page,
      pageSize,
    };
  }

  async get(id: string): Promise<ExchangeRateSummary> {
    return toExchangeRateSummary(await this.findOrThrow(id));
  }

  async create(dto: CreateExchangeRateDto): Promise<ExchangeRateSummary> {
    const effectiveDate = parseDateOnly(dto.effectiveDate);
    await this.ensureDateAvailable(effectiveDate);

    try {
      const rate = await this.prisma.exchangeRate.create({
        data: {
          lbpPerUsd: toDecimal(dto.lbpPerUsd),
          effectiveDate,
        },
      });
      return toExchangeRateSummary(rate);
    } catch (error) {
      throw isUniqueViolation(error) ? new ConflictException(DUPLICATE_DATE) : error;
    }
  }

  async update(id: string, dto: UpdateExchangeRateDto): Promise<ExchangeRateSummary> {
    const existing = await this.findOrThrow(id);
    const effectiveDate =
      dto.effectiveDate !== undefined ? parseDateOnly(dto.effectiveDate) : existing.effectiveDate;

    if (
      dto.effectiveDate !== undefined &&
      toDateOnly(effectiveDate) !== toDateOnly(existing.effectiveDate)
    ) {
      await this.ensureDateAvailable(effectiveDate, existing.id);
    }

    const data: Prisma.ExchangeRateUpdateInput = {};
    if (dto.effectiveDate !== undefined) {
      data.effectiveDate = effectiveDate;
    }
    if (dto.lbpPerUsd !== undefined) {
      data.lbpPerUsd = toDecimal(dto.lbpPerUsd);
    }

    try {
      const rate = await this.prisma.exchangeRate.update({ where: { id }, data });
      return toExchangeRateSummary(rate);
    } catch (error) {
      throw isUniqueViolation(error) ? new ConflictException(DUPLICATE_DATE) : error;
    }
  }

  private async findOrThrow(id: string): Promise<ExchangeRate> {
    const rate = await this.prisma.exchangeRate.findUnique({ where: { id } });
    if (!rate) {
      throw new NotFoundException('Exchange rate not found.');
    }
    return rate;
  }

  private async ensureDateAvailable(effectiveDate: Date, excludeId?: string): Promise<void> {
    const clash = await this.prisma.exchangeRate.findFirst({
      where: {
        effectiveDate,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (clash) {
      throw new ConflictException(DUPLICATE_DATE);
    }
  }
}
