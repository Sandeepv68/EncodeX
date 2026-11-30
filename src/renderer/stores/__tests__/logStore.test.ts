import { describe, it, expect, beforeEach } from 'vitest';
import { useLogStore } from '../logStore';
import { LOG_MAX_TEXT_CHARS } from '../../../shared/constants';
import type { LogEntry } from '../../../shared/types';

function makeEntry(text: string): LogEntry {
  return { timestamp: '2026-01-01T00:00:00.000Z', level: 'INFO', source: 'renderer', text };
}

describe('logStore', () => {
  beforeEach(() => {
    useLogStore.setState({ entries: [] });
  });

  it('starts with empty entries', () => {
    expect(useLogStore.getState().entries).toEqual([]);
  });

  it('addEntry appends entries in order', () => {
    useLogStore.getState().addEntry(makeEntry('first'));
    useLogStore.getState().addEntry(makeEntry('second'));
    expect(useLogStore.getState().entries.map((e) => e.text)).toEqual(['first', 'second']);
  });

  it('caps entries at MAX_ENTRIES (2000)', () => {
    for (let i = 0; i < 2100; i += 1) {
      useLogStore.getState().addEntry(makeEntry(`entry-${i}`));
    }
    const entries = useLogStore.getState().entries;
    expect(entries).toHaveLength(2000);
    expect(entries[0].text).toBe('entry-100');
    expect(entries[1999].text).toBe('entry-2099');
  });

  it('clear empties the log', () => {
    useLogStore.getState().addEntry(makeEntry('x'));
    useLogStore.getState().clear();
    expect(useLogStore.getState().entries).toEqual([]);
  });

  it('replaceEntries swaps the whole list for the seeded history', () => {
    useLogStore.getState().addEntry(makeEntry('old'));
    useLogStore.getState().replaceEntries([makeEntry('seeded')]);
    expect(useLogStore.getState().entries.map((e) => e.text)).toEqual(['seeded']);
  });

  it('replaceEntries caps the seeded history at MAX_ENTRIES (2000)', () => {
    const history = Array.from({ length: 2100 }, (_, i) => makeEntry(`entry-${i}`));
    useLogStore.getState().replaceEntries(history);
    const entries = useLogStore.getState().entries;
    expect(entries).toHaveLength(2000);
    expect(entries[0].text).toBe('entry-100');
  });

  it('bounds oversized entry text', () => {
    useLogStore.getState().addEntry(makeEntry('x'.repeat(LOG_MAX_TEXT_CHARS + 100)));
    const text = useLogStore.getState().entries[0].text;
    expect(text).toHaveLength(LOG_MAX_TEXT_CHARS + 1);
    expect(text.endsWith('…')).toBe(true);
  });

  it('bounds oversized seeded history text', () => {
    useLogStore.getState().replaceEntries([makeEntry('y'.repeat(LOG_MAX_TEXT_CHARS + 100))]);
    const text = useLogStore.getState().entries[0].text;
    expect(text).toHaveLength(LOG_MAX_TEXT_CHARS + 1);
    expect(text.endsWith('…')).toBe(true);
  });
});
