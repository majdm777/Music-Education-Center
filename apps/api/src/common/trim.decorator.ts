import { Transform } from 'class-transformer';

/**
 * Trims a string before validation so a pasted value with leading or trailing
 * spaces is stored cleanly and a whitespace-only name fails `@MinLength`.
 */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));
