import type { GradeDetailResponse, GradeListResponse, GradeSummary } from '@mec/shared';
import { authorizedFetch } from '@/lib/server-api';
import type { GradeFilters } from '@/lib/grades';

export async function listGrades(filters: GradeFilters): Promise<GradeListResponse | null> {
  const params = new URLSearchParams({
    status: filters.status,
    page: String(filters.page),
  });

  if (filters.search) {
    params.set('search', filters.search);
  }

  const response = await authorizedFetch(`/api/grades?${params.toString()}`);
  if (!response?.ok) {
    return null;
  }

  return (await response.json()) as GradeListResponse;
}

export type GradeLookup =
  { status: 'ok'; grade: GradeSummary } | { status: 'not-found' } | { status: 'error' };

export async function getGrade(id: string): Promise<GradeLookup> {
  const response = await authorizedFetch(`/api/grades/${encodeURIComponent(id)}`);

  if (!response) {
    return { status: 'error' };
  }
  if (response.status === 404) {
    return { status: 'not-found' };
  }
  if (!response.ok) {
    return { status: 'error' };
  }

  const data = (await response.json()) as GradeDetailResponse;
  return { status: 'ok', grade: data.grade };
}
