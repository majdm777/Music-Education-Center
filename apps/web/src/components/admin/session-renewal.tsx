'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { shouldRenewOnActivity } from '@/lib/session-activity';

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'scroll'] as const;

/**
 * Renews the session cookie on real user activity. Server-rendered page
 * navigations cannot write cookies, so without this the token would expire 30
 * minutes after sign-in even for an active admin. A 401 sends the browser back
 * to the login screen after the idle window closes.
 */
export function SessionRenewal() {
  const router = useRouter();

  useEffect(() => {
    let lastRenewedAt = Date.now();
    let inFlight = false;

    async function renew() {
      if (inFlight || !shouldRenewOnActivity(lastRenewedAt, Date.now())) {
        return;
      }

      inFlight = true;
      lastRenewedAt = Date.now();

      try {
        const response = await fetch('/api/auth/session', { cache: 'no-store' });
        if (response.status === 401) {
          router.replace('/login');
        }
      } catch {
        // Offline for a moment: the next activity retries, and the API still
        // rejects the cookie once it actually expires.
      } finally {
        inFlight = false;
      }
    }

    const onActivity = () => {
      void renew();
    };

    for (const event of ACTIVITY_EVENTS) {
      window.addEventListener(event, onActivity, { passive: true });
    }

    return () => {
      for (const event of ACTIVITY_EVENTS) {
        window.removeEventListener(event, onActivity);
      }
    };
  }, [router]);

  return null;
}
