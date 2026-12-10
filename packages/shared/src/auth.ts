/**
 * Session constants shared by the API and the web server-side session check.
 *
 * The admin session is a short-lived signed token in an HttpOnly cookie. The
 * API renews it on activity, so the effective timeout is 30 minutes of
 * inactivity rather than 30 minutes from sign-in.
 */
export const SESSION_COOKIE = 'mec_session';

/** Idle timeout. Every authenticated request inside the window renews it. */
export const SESSION_TTL_SECONDS = 30 * 60;
export const SESSION_TTL_MS = SESSION_TTL_SECONDS * 1000;
