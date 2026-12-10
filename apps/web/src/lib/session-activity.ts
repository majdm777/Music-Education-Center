/**
 * Client-space activity throttle for session renewal. The API renews a token
 * once it is five minutes old; the browser only needs to ask that often.
 */
export const SESSION_ACTIVITY_RENEW_MS = 5 * 60 * 1000;

export function shouldRenewOnActivity(lastRenewedAt: number, now: number): boolean {
  return now - lastRenewedAt >= SESSION_ACTIVITY_RENEW_MS;
}
