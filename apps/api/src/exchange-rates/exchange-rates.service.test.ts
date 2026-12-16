import { Prisma, type ExchangeRate } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExchangeRatesService, toExchangeRateSummary } from './exchange-rates.service';

type Delegate = {
  count: ReturnType<typeof vi.fn>;
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  findFirst: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

type PrismaMock = {
  exchangeRate: Delegate;
  $transaction: ReturnType<typeof vi.fn>;
};

function makePrisma(): PrismaMock {
  const exchangeRate: Delegate = {
    count: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };

  return {
    exchangeRate,
    $transaction: vi.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
  };
}

function makeRate(overrides: Partial<ExchangeRate> = {}): ExchangeRate {
  return {
    id: 'rate-1',
    lbpPerUsd: new Prisma.Decimal('89500.00'),
    effectiveDate: new Date('2026-12-15T00:00:00.000Z'),
    createdAt: new Date('2026-12-15T10:00:00.000Z'),
    updatedAt: new Date('2026-12-15T10:00:00.000Z'),
    ...overrides,
  };
}

function uniqueError(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'test',
  });
}

describe('toExchangeRateSummary', () => {
  it('converts decimal rate and date-only effectiveDate', () => {
    expect(toExchangeRateSummary(makeRate())).toEqual({
      id: 'rate-1',
      lbpPerUsd: 89500,
      effectiveDate: '2026-12-15',
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-15T10:00:00.000Z',
    });
  });
});

describe('ExchangeRatesService.list', () => {
  let prisma: PrismaMock;
  let service: ExchangeRatesService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ExchangeRatesService(prisma as never);
  });

  it('returns rates newest-effective-date first', async () => {
    prisma.exchangeRate.count.mockResolvedValue(1);
    prisma.exchangeRate.findMany.mockResolvedValue([makeRate()]);

    const result = await service.list({});

    expect(prisma.exchangeRate.findMany).toHaveBeenCalledWith({
      orderBy: [{ effectiveDate: 'desc' }, { id: 'desc' }],
      skip: 0,
      take: 20,
    });
    expect(result).toEqual({
      rates: [expect.objectContaining({ id: 'rate-1', effectiveDate: '2026-12-15' })],
      total: 1,
      page: 1,
      pageSize: 20,
    });
  });

  it('applies page offset', async () => {
    prisma.exchangeRate.count.mockResolvedValue(0);
    prisma.exchangeRate.findMany.mockResolvedValue([]);

    await service.list({ page: 3, pageSize: 10 });

    expect(prisma.exchangeRate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
    );
  });
});

describe('ExchangeRatesService.create', () => {
  let prisma: PrismaMock;
  let service: ExchangeRatesService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ExchangeRatesService(prisma as never);
  });

  it('creates a rate for a real date', async () => {
    prisma.exchangeRate.findFirst.mockResolvedValue(null);
    prisma.exchangeRate.create.mockResolvedValue(makeRate());

    const result = await service.create({ lbpPerUsd: 89500, effectiveDate: '2026-12-15' });

    expect(prisma.exchangeRate.create).toHaveBeenCalledWith({
      data: {
        lbpPerUsd: new Prisma.Decimal('89500'),
        effectiveDate: new Date('2026-12-15T00:00:00.000Z'),
      },
    });
    expect(result.lbpPerUsd).toBe(89500);
  });

  it('rejects an invalid calendar date', async () => {
    await expect(
      service.create({ lbpPerUsd: 89500, effectiveDate: '2026-02-31' }),
    ).rejects.toMatchObject({
      status: 400,
    });
    expect(prisma.exchangeRate.create).not.toHaveBeenCalled();
  });

  it('rejects a duplicate effective date', async () => {
    prisma.exchangeRate.findFirst.mockResolvedValue({ id: 'other' });

    await expect(
      service.create({ lbpPerUsd: 89500, effectiveDate: '2026-12-15' }),
    ).rejects.toMatchObject({
      status: 409,
    });
  });

  it('maps a racing unique violation to conflict', async () => {
    prisma.exchangeRate.findFirst.mockResolvedValue(null);
    prisma.exchangeRate.create.mockRejectedValue(uniqueError());

    await expect(
      service.create({ lbpPerUsd: 89500, effectiveDate: '2026-12-15' }),
    ).rejects.toMatchObject({
      status: 409,
    });
  });
});

describe('ExchangeRatesService.update', () => {
  let prisma: PrismaMock;
  let service: ExchangeRatesService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ExchangeRatesService(prisma as never);
  });

  it('updates only sent fields', async () => {
    prisma.exchangeRate.findUnique.mockResolvedValue(makeRate());
    prisma.exchangeRate.update.mockResolvedValue(
      makeRate({ lbpPerUsd: new Prisma.Decimal('90000.00') }),
    );

    await service.update('rate-1', { lbpPerUsd: 90000 });

    expect(prisma.exchangeRate.update).toHaveBeenCalledWith({
      where: { id: 'rate-1' },
      data: { lbpPerUsd: new Prisma.Decimal('90000') },
    });
  });

  it('checks date uniqueness when the date changes', async () => {
    prisma.exchangeRate.findUnique.mockResolvedValue(makeRate());
    prisma.exchangeRate.findFirst.mockResolvedValue({ id: 'other' });

    await expect(service.update('rate-1', { effectiveDate: '2026-12-16' })).rejects.toMatchObject({
      status: 409,
    });
  });

  it('throws when the rate does not exist', async () => {
    prisma.exchangeRate.findUnique.mockResolvedValue(null);

    await expect(service.update('missing', { lbpPerUsd: 1 })).rejects.toMatchObject({
      status: 404,
    });
  });
});
