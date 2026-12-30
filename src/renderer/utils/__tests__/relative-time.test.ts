import { describe, it, expect } from 'vitest';
import { formatTimeAgo } from '../relative-time';

describe('formatTimeAgo', () => {
  const now = 1_700_000_000_000;
  it.each([
    [now - 5_000, /5 sec\. ago/],
    [now - 5 * 60_000, /5 min\. ago/],
    [now - 3 * 3_600_000, /3 hr\. ago/],
    [now - 2 * 86_400_000, /2 days ago/],
  ])('formats elapsed time %#', (timestamp, expected) => {
    expect(formatTimeAgo(timestamp, now, 'en-US')).toMatch(expected);
  });

  it('treats future timestamps as just now', () => {
    expect(formatTimeAgo(now + 10_000, now, 'en-US')).toMatch(/0 sec\. ago/);
  });
});
