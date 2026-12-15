import type { AppSettings, TeacherListResponse } from '@mec/shared';
import { DEFAULT_APP_SETTINGS } from '@mec/shared';
import { authorizedFetch } from '@/lib/server-api';

export async function getSettings(): Promise<AppSettings> {
  const response = await authorizedFetch('/api/settings');
  if (!response?.ok) return DEFAULT_APP_SETTINGS;
  return (await response.json()) as AppSettings;
}

export async function listTeachers(): Promise<TeacherListResponse | null> {
  const params = new URLSearchParams({ status: 'active', page: '1', pageSize: '100' });
  const response = await authorizedFetch(`/api/teachers?${params.toString()}`);
  if (!response?.ok) return null;
  return (await response.json()) as TeacherListResponse;
}
