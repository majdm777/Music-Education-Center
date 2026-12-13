import {
  SESSION_COOKIE,
  loadWebEnv,
  type StudentDetailResponse,
  type StudentListResponse,
  type StudentSummary,
} from '@mec/shared';
import { cookies } from 'next/headers';
import type { StudentFilters } from '@/lib/students';

// Same direct-server access pattern as `lib/auth.ts`: the page reads the admin
// cookie and forwards it to the API, while the browser keeps the /api rewrite.
function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charAt(end - 1) === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}

const apiUrl = stripTrailingSlashes(loadWebEnv().API_URL);

async function authorizedFetch(path: string): Promise<Response | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  try {
    return await fetch(`${apiUrl}${path}`, {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
      cache: 'no-store',
    });
  } catch {
    // An unreachable API is shown as a load error; the layout already fails
    // closed when the session itself cannot be verified.
    return null;
  }
}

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
