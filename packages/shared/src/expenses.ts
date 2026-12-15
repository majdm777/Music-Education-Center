/**
 * Expense records shared by the API and the admin web app.
 *
 * Expenses are money out. Amounts are positive and every row snapshots the
 * currency, rate and USD value so changing the exchange rate never rewrites
 * history. Corrections are voids, not deletes.
 */

export const EXPENSE_CATEGORIES = [
  'TEACHER_PAY',
  'RENT',
  'UTILITIES',
  'EQUIPMENT',
  'MARKETING',
  'OTHER',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const CURRENCIES = ['USD', 'LBP'] as const;
export type Currency = (typeof CURRENCIES)[number];

export type ExpenseStatusFilter = 'active' | 'voided' | 'all';
export const EXPENSE_STATUS_FILTERS: readonly ExpenseStatusFilter[] = ['active', 'voided', 'all'];

export interface ExpenseSummary {
  id: string;
  category: ExpenseCategory;
  description: string;
  /** Date in YYYY-MM-DD format. */
  date: string;
  teacherId: string | null;
  teacherName: string | null;
  notes: string | null;
  amount: number;
  currency: Currency;
  lbpPerUsd: number;
  amountUsd: number;
  voidedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseInput {
  category: ExpenseCategory;
  description: string;
  /** Date in YYYY-MM-DD format. */
  date: string;
  teacherId?: string | null;
  notes?: string | null;
  amount: number;
  currency: Currency;
  lbpPerUsd: number;
}

export interface ExpenseListResponse {
  expenses: ExpenseSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ExpenseDetailResponse {
  expense: ExpenseSummary;
}

export const EXPENSE_FIELD_LIMITS = {
  description: 200,
  notes: 500,
  amountMin: 0.01,
  amountMax: 999_999_999.99,
  lbpPerUsdMin: 1,
  lbpPerUsdMax: 999_999_999.99,
} as const;

export const EXPENSE_DEFAULT_PAGE_SIZE = 20;
export const EXPENSE_MAX_PAGE_SIZE = 100;
