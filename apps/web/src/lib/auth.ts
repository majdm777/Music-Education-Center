import { SESSION_COOKIE, loadWebEnv } from '@mec/shared';
import { cookies } from 'next/headers';
import type { AdminSummary } from './admin';

// Trimming the trailing slash avoids a `//` in the path the API sees. A plain
// loop keeps this free of a backtracking regex.
function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charAt(end - 1) === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}

// The API is reached directly from the server; the browser keeps using the
// same-origin /api rewrite. Validated once per server process.
const apiUrl = stripTrailingSlashes(loadWebEnv().API_URL);

/**
 * Resolves the browser's session cookie through the API. The check lives in the
 * API so route protection and token revocation use one source of truth; page
 * layouts only decide whether to render or redirect.
 */
export async function getAdminSession(): Promise<AdminSummary | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  try {
    const response = await fetch(`${apiUrl}/api/auth/session`, {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as { admin?: AdminSummary };
    return data.admin ?? null;
  } catch {
    // An unreachable API fails closed: the admin sees the login screen.
    return null;
  }
}
