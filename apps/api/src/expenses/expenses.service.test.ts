import { Prisma, type Expense } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExpensesService } from './expenses.service';

type ExpenseWithTeacher = Expense & { teacher: { fullName: string } | null };

type Delegate = {
  count: ReturnType<typeof vi.fn>;
  findMany: ReturnType<typeof vi.fn>;
  findUnique: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

type PrismaMock = {
  expense: Delegate;
  $transaction: ReturnType<typeof vi.fn>;
};

function makePrisma(): PrismaMock {
  const expense: Delegate = {
    count: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };
  return {
    expense,
    $transaction: vi.fn(async (operations: Promise<unknown>[]) => Promise.all(operations)),
  };
}

function makeExpense(overrides: Partial<ExpenseWithTeacher> = {}): ExpenseWithTeacher {
  return {
    id: 'exp-1',
    category: 'RENT',
    description: 'Office rent',
    date: new Date('2026-12-01T00:00:00.000Z'),
    teacherId: null,
    notes: null,
    amount: new Prisma.Decimal('100.00'),
    currency: 'USD',
    lbpPerUsd: new Prisma.Decimal('89500.00'),
    amountUsd: new Prisma.Decimal('100.00'),
    voidedAt: null,
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    updatedAt: new Date('2026-12-01T10:00:00.000Z'),
    teacher: null,
    ...overrides,
  };
}

describe('ExpensesService.create', () => {
  let prisma: PrismaMock;
  let service: ExpensesService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ExpensesService(prisma as never);
  });

  it('stores USD amount as amountUsd', async () => {
    prisma.expense.create.mockResolvedValue(makeExpense());

    const result = await service.create({
      category: 'RENT',
      description: 'Office rent',
      date: '2026-12-01',
      amount: 100,
      currency: 'USD',
      lbpPerUsd: 89500,
    });

    expect(prisma.expense.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amount: new Prisma.Decimal('100'),
          amountUsd: new Prisma.Decimal('100.00'),
        }),
      }),
    );
    expect(result.amountUsd).toBe(100);
  });

  it('converts LBP to USD amountUsd', async () => {
    prisma.expense.create.mockResolvedValue(
      makeExpense({
        amount: new Prisma.Decimal('8950000.00'),
        currency: 'LBP',
        lbpPerUsd: new Prisma.Decimal('89500.00'),
        amountUsd: new Prisma.Decimal('100.00'),
      }),
    );

    await service.create({
      category: 'RENT',
      description: 'Office rent',
      date: '2026-12-01',
      amount: 8950000,
      currency: 'LBP',
      lbpPerUsd: 89500,
    });

    expect(prisma.expense.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          amountUsd: new Prisma.Decimal('100.00'),
        }),
      }),
    );
  });
});

describe('ExpensesService.void', () => {
  let prisma: PrismaMock;
  let service: ExpensesService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ExpensesService(prisma as never);
  });

  it('voids an active expense', async () => {
    prisma.expense.findUnique.mockResolvedValue(makeExpense());
    prisma.expense.update.mockResolvedValue(
      makeExpense({ voidedAt: new Date('2026-12-02T00:00:00.000Z') }),
    );

    const result = await service.void('exp-1');

    expect(prisma.expense.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'exp-1' },
        data: { voidedAt: expect.any(Date) },
      }),
    );
    expect(result.voidedAt).toBe('2026-12-02T00:00:00.000Z');
  });

  it('rejects voiding an already voided expense', async () => {
    prisma.expense.findUnique.mockResolvedValue(
      makeExpense({ voidedAt: new Date('2026-12-02T00:00:00.000Z') }),
    );

    await expect(service.void('exp-1')).rejects.toMatchObject({ status: 409 });
    expect(prisma.expense.update).not.toHaveBeenCalled();
  });
});

describe('ExpensesService.update', () => {
  let prisma: PrismaMock;
  let service: ExpensesService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ExpensesService(prisma as never);
  });

  it('rejects editing a voided expense', async () => {
    prisma.expense.findUnique.mockResolvedValue(
      makeExpense({ voidedAt: new Date('2026-12-02T00:00:00.000Z') }),
    );

    await expect(service.update('exp-1', { description: 'x' })).rejects.toMatchObject({
      status: 409,
    });
  });
});
