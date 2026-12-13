import type { TeacherDetailResponse, TeacherListResponse, TeacherSummary } from '@mec/shared';
import { authorizedFetch } from '@/lib/server-api';
import type { TeacherFilters } from '@/lib/teachers';

export async function listTeachers(filters: TeacherFilters): Promise<TeacherListResponse | null> {
  const params = new URLSearchParams({
    status: filters.status,
    page: String(filters.page),
  });

  if (filters.search) {
    params.set('search', filters.search);
  }

  const response = await authorizedFetch(`/api/teachers?${params.toString()}`);
  if (!response?.ok) {
    return null;
  }

  return (await response.json()) as TeacherListResponse;
}

export type TeacherLookup =
  { status: 'ok'; teacher: TeacherSummary } | { status: 'not-found' } | { status: 'error' };

export async function getTeacher(id: string): Promise<TeacherLookup> {
  const response = await authorizedFetch(`/api/teachers/${encodeURIComponent(id)}`);

  if (!response) {
    return { status: 'error' };
  }
  if (response.status === 404) {
    return { status: 'not-found' };
  }
  if (!response.ok) {
    return { status: 'error' };
  }

  const data = (await response.json()) as TeacherDetailResponse;
  return { status: 'ok', teacher: data.teacher };
}
