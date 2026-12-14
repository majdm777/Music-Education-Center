import type { SubjectDetailResponse, SubjectListResponse, SubjectSummary } from '@mec/shared';
import { authorizedFetch } from '@/lib/server-api';
import type { SubjectFilters } from '@/lib/subjects';

export async function listSubjects(filters: SubjectFilters): Promise<SubjectListResponse | null> {
  const params = new URLSearchParams({
    type: filters.status,
    page: String(filters.page),
  });

  if (filters.search) {
    params.set('search', filters.search);
  }

  const response = await authorizedFetch(`/api/subjects?${params.toString()}`);
  if (!response?.ok) {
    return null;
  }

  return (await response.json()) as SubjectListResponse;
}

export type SubjectLookup =
  { status: 'ok'; subject: SubjectSummary } | { status: 'not-found' } | { status: 'error' };

export async function getSubject(id: string): Promise<SubjectLookup> {
  const response = await authorizedFetch(`/api/subjects/${encodeURIComponent(id)}`);

  if (!response) {
    return { status: 'error' };
  }
  if (response.status === 404) {
    return { status: 'not-found' };
  }
  if (!response.ok) {
    return { status: 'error' };
  }

  const data = (await response.json()) as SubjectDetailResponse;
  return { status: 'ok', subject: data.subject };
}
