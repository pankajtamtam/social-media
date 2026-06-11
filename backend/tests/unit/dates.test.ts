import { addMinutes, diffMinutes, isPast, clampDateRange } from '../../src/utils/dates';

describe('dates', () => {
  it('addMinutes / diffMinutes', () => {
    const t0 = new Date('2026-01-01T00:00:00Z');
    expect(addMinutes(t0, 60).getTime() - t0.getTime()).toBe(3_600_000);
    expect(diffMinutes(addMinutes(t0, 90), t0)).toBe(90);
  });

  it('isPast', () => {
    expect(isPast(null)).toBe(false);
    expect(isPast(new Date(Date.now() - 1_000))).toBe(true);
    expect(isPast(new Date(Date.now() + 60_000))).toBe(false);
  });

  it('clampDateRange parses valid ISO and ignores garbage', () => {
    const r = clampDateRange('2026-01-01', 'not-a-date');
    expect(r.from?.toISOString().startsWith('2026-01-01')).toBe(true);
    expect(r.to).toBeUndefined();
  });
});
