import { SESSION_COOKIE, loadWebEnv } from '@mec/shared';
import { cookies } from 'next/headers';

// Same direct-server access pattern as `lib/auth.ts`: server pages read the
// admin cookie and forward it to the API, while the browser keeps the /api
// rewrite.
function stripTrailingSlashes(value: string): string {
  let end = value.length;
  while (end > 0 && value.charAt(end - 1) === '/') {
    end -= 1;
  }
  return value.slice(0, end);
}

const apiUrl = stripTrailingSlashes(loadWebEnv().API_URL);

/**
 * Calls the API from a server component with the admin session cookie.
 * Returns null when there is no cookie or the API cannot be reached; the
 * caller shows a load error, and the admin layout fails closed on a bad
 * session before this runs.
 */
export async function authorizedFetch(path: string): Promise<Response | null> {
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
    return null;
  }
}
