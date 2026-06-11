import { describe, it, expect } from 'vitest';
import { fmtMinutes, fmtNumber, fmtPercent, fmtDate } from '@/utils/format';

describe('format', () => {
  it('fmtMinutes', () => {
    expect(fmtMinutes(0)).toBe('0m');
    expect(fmtMinutes(45)).toBe('45m');
    expect(fmtMinutes(60)).toBe('1h');
    expect(fmtMinutes(75)).toBe('1h 15m');
    expect(fmtMinutes(60 * 25)).toBe('1d 1h');
  });

  it('fmtNumber + fmtPercent gracefully handle null', () => {
    expect(fmtNumber(null)).toBe('—');
    expect(fmtPercent(undefined)).toBe('—');
    expect(fmtNumber(1234)).toBe('1,234');
    expect(fmtPercent(42.55, 1)).toBe('42.6%');
  });

  it('fmtDate returns dash for null and parses ISO', () => {
    expect(fmtDate(null)).toBe('—');
    expect(fmtDate('2026-06-09T10:00:00Z')).toMatch(/Jun 2026/);
  });
});
