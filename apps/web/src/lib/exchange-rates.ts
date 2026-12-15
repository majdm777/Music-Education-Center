import type { ExchangeRateInput } from '@mec/shared';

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

export function exchangeRatesHref(page: number): string {
  if (page <= 1) {
    return '/expenses';
  }
  return `/expenses?ratePage=${page}`;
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
