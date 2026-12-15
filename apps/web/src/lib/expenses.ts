import {
  EXPENSE_CATEGORIES,
  EXPENSE_STATUS_FILTERS,
  type ExpenseCategory,
  type ExpenseInput,
  type ExpenseStatusFilter,
} from '@mec/shared';

export interface ExpenseFilters {
  status: ExpenseStatusFilter;
  category?: ExpenseCategory;
  page: number;
}

export type ExpenseSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseExpenseFilters(params: ExpenseSearchParams): ExpenseFilters {
  const statusRaw = first(params.status);
  const categoryRaw = first(params.category);
  const page = Number(first(params.page));
  return {
    status: EXPENSE_STATUS_FILTERS.includes(statusRaw as ExpenseStatusFilter)
      ? (statusRaw as ExpenseStatusFilter)
      : 'active',
    category: EXPENSE_CATEGORIES.includes(categoryRaw as ExpenseCategory)
      ? (categoryRaw as ExpenseCategory)
      : undefined,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function expensesHref(filters: ExpenseFilters, page = filters.page, ratePage = 1): string {
  const params = new URLSearchParams();
  if (filters.status !== 'active') params.set('status', filters.status);
  if (filters.category) params.set('category', filters.category);
  if (page > 1) params.set('page', String(page));
  if (ratePage > 1) params.set('ratePage', String(ratePage));
  const query = params.toString();
  return query ? `/expenses?${query}` : '/expenses';
}

export interface ExpenseFormValues {
  category: ExpenseCategory;
  description: string;
  date: string;
  teacherId: string;
  notes: string;
  amount: string;
  currency: 'USD' | 'LBP';
  lbpPerUsd: string;
}

export function expenseInputFromForm(values: ExpenseFormValues): ExpenseInput {
  return {
    category: values.category,
    description: values.description.trim(),
    date: values.date,
    teacherId: values.teacherId || null,
    notes: values.notes.trim() || null,
    amount: Number(values.amount),
    currency: values.currency,
    lbpPerUsd: Number(values.lbpPerUsd),
  };
}
