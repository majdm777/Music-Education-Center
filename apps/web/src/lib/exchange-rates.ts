import type { ExchangeRateInput } from '@mec/shared';
import type { ExpenseFilters } from './expenses';

export interface ExchangeRateFilters {
  page: number;
}

export type ExchangeRateSearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parseExchangeRateFilters(params: ExchangeRateSearchParams): ExchangeRateFilters {
  const page = Number(first(params.ratePage));
  return {
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function exchangeRatesHref(
  ratePage: number,
  expenseFilters?: Pick<ExpenseFilters, 'status' | 'category' | 'page'>,
): string {
  const params = new URLSearchParams();
  if (expenseFilters?.status && expenseFilters.status !== 'active')
    params.set('status', expenseFilters.status);
  if (expenseFilters?.category) params.set('category', expenseFilters.category);
  if (expenseFilters?.page && expenseFilters.page > 1)
    params.set('page', String(expenseFilters.page));
  if (ratePage > 1) params.set('ratePage', String(ratePage));
  const query = params.toString();
  return query ? `/expenses?${query}` : '/expenses';
}

export interface ExchangeRateFormValues {
  lbpPerUsd: string;
  effectiveDate: string;
}

export function exchangeRateInputFromForm(values: ExchangeRateFormValues): ExchangeRateInput {
  return {
    lbpPerUsd: Number(values.lbpPerUsd),
    effectiveDate: values.effectiveDate.trim(),
  };
}
