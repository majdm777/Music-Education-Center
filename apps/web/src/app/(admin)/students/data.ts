import type { StudentDetailResponse, StudentListResponse, StudentSummary } from '@mec/shared';
import { authorizedFetch } from '@/lib/server-api';
import type { StudentFilters } from '@/lib/students';

export async function listStudents(filters: StudentFilters): Promise<StudentListResponse | null> {
  const params = new URLSearchParams({
    status: filters.status,
    page: String(filters.page),
  });

  if (filters.search) {
    params.set('search', filters.search);
  }

  const response = await authorizedFetch(`/api/students?${params.toString()}`);
  if (!response?.ok) {
    return null;
  }

  return (await response.json()) as StudentListResponse;
}

export type StudentLookup =
  { status: 'ok'; student: StudentSummary } | { status: 'not-found' } | { status: 'error' };

export async function getStudent(id: string): Promise<StudentLookup> {
  const response = await authorizedFetch(`/api/students/${encodeURIComponent(id)}`);

  if (!response) {
    return { status: 'error' };
  }
  if (response.status === 404) {
    return { status: 'not-found' };
  }
  if (!response.ok) {
    return { status: 'error' };
  }

  const data = (await response.json()) as StudentDetailResponse;
  return { status: 'ok', student: data.student };
}
