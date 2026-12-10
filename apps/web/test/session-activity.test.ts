import { describe, expect, it } from 'vitest';
import { SESSION_ACTIVITY_RENEW_MS, shouldRenewOnActivity } from '@/lib/session-activity';

describe('session activity renewal', () => {
  const now = 1_700_000_000_000;

  it('does not renew on every click', () => {
    expect(shouldRenewOnActivity(now, now)).toBe(false);
    expect(shouldRenewOnActivity(now, now + SESSION_ACTIVITY_RENEW_MS - 1)).toBe(false);
  });

  it('renews after five minutes of activity', () => {
    expect(shouldRenewOnActivity(now, now + SESSION_ACTIVITY_RENEW_MS)).toBe(true);
    expect(shouldRenewOnActivity(now, now + 30 * 60 * 1000)).toBe(true);
  });
});
