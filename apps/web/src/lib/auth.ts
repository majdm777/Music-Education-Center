import { SESSION_COOKIE, loadWebEnv } from '@mec/shared';
import { cookies } from 'next/headers';
import type { AdminSummary } from './admin';

// The API is reached directly from the server; the browser keeps using the
// same-origin /api rewrite. Validated once per server process.
const apiUrl = loadWebEnv().API_URL.replace(/\/+$/, '');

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
