import type {
  ExchangeRateListResponse,
  ExpenseListResponse,
  TeacherListResponse,
} from '@mec/shared';
import { authorizedFetch } from '@/lib/server-api';
import type { ExchangeRateFilters } from '@/lib/exchange-rates';
import type { ExpenseFilters } from '@/lib/expenses';

export async function listExchangeRates(
  filters: ExchangeRateFilters,
): Promise<ExchangeRateListResponse | null> {
  const params = new URLSearchParams({ page: String(filters.page) });
  const response = await authorizedFetch(`/api/exchange-rates?${params.toString()}`);
  if (!response?.ok) return null;
  return (await response.json()) as ExchangeRateListResponse;
}

export async function listExpenses(filters: ExpenseFilters): Promise<ExpenseListResponse | null> {
  const params = new URLSearchParams({
    status: filters.status,
    page: String(filters.page),
  });
  if (filters.category) params.set('category', filters.category);
  const response = await authorizedFetch(`/api/expenses?${params.toString()}`);
  if (!response?.ok) return null;
  return (await response.json()) as ExpenseListResponse;
}

export async function listActiveTeachers(): Promise<TeacherListResponse | null> {
  const params = new URLSearchParams({ status: 'active', page: '1', pageSize: '100' });
  const response = await authorizedFetch(`/api/teachers?${params.toString()}`);
  if (!response?.ok) return null;
  return (await response.json()) as TeacherListResponse;
}
