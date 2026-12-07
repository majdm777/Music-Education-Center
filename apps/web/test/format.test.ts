import { describe, expect, it } from 'vitest';
import {
  CENTER_TIME_ZONE,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
} from '@/lib/format';

describe('number formatting', () => {
  it('formats English numbers with Western digits', () => {
    expect(formatNumber(1234.5, 'en')).toBe('1,234.5');
  });

  it('formats Arabic numbers with Arabic-Indic digits', () => {
    const formatted = formatNumber(1234.5, 'ar');

    expect(formatted).not.toBe(formatNumber(1234.5, 'en'));
    expect(formatted).toMatch(/[٠-٩]/);
  });

  it('passes options through to Intl', () => {
    expect(formatNumber(0.256, 'en', { style: 'percent' })).toBe('26%');
  });
});

describe('currency formatting', () => {
  it('formats USD per locale', () => {
    expect(formatCurrency(24, 'en', 'USD')).toBe('$24.00');
    expect(formatCurrency(24, 'ar', 'USD')).toContain('US$');
  });

  it('defaults to USD', () => {
    expect(formatCurrency(10, 'en')).toBe('$10.00');
  });
});

describe('date formatting', () => {
  it('formats an English date', () => {
    expect(formatDate('2026-12-07T12:00:00Z', 'en')).toBe('Dec 7, 2026');
  });

  it('formats an Arabic date with Arabic-Indic digits', () => {
    expect(formatDate('2026-12-07T12:00:00Z', 'ar')).toMatch(/[٠-٩]/);
  });

  it('uses the center time zone, not UTC', () => {
    // 23:30 UTC is already the next day in Beirut (UTC+2 in December).
    expect(CENTER_TIME_ZONE).toBe('Asia/Beirut');
    expect(formatDateTime('2026-12-07T23:30:00Z', 'en')).toContain('Dec 8, 2026');
  });

  it('rejects an invalid date', () => {
    expect(() => formatDate('not a date', 'en')).toThrow(RangeError);
  });
});
