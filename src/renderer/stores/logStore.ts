/**
 * @fileoverview Zustand store for application logs state.
 * Holds the in-memory ring of log entries rendered by the log viewer and the
 * actions to append entries and clear the log.
 *
 * State held:
 *  - entries: chronological list of LogEntry objects
 *
 * Behavior notes:
 *  - addEntry appends a new entry while trimming the oldest one when the list
 *    reaches LOG_MAX_ENTRIES (2000), keeping memory bounded.
 *  - clear empties the list entirely.
 *
 * Consumers:
 *  - The log viewer / log panel components (renderer)
 */

import { create } from 'zustand';
import { LOG_MAX_ENTRIES, LOG_MAX_TEXT_CHARS } from '../../shared/constants';
import type { LogState } from './types';
import type { LogEntry } from '../../shared/types';

/**
 * Zustand store for application log state.
 * Maintains a capped, chronological list of log entries and provides addEntry
 * and clear actions. Implemented as a module-level singleton so any renderer
 * module (including components and other stores) can push log lines through
 * useLogStore.getState().addEntry(...).
 * @const {UseBoundStore<StoreApi<LogState>>} useLogStore
 */
function boundLogEntry(entry: LogEntry): LogEntry {
  if (entry.text.length <= LOG_MAX_TEXT_CHARS) return entry;
  return { ...entry, text: `${entry.text.slice(0, LOG_MAX_TEXT_CHARS)}…` };
}

export const useLogStore = create<LogState>((set) => ({
  entries: [],
  /**
   * Appends a log entry, trimming the oldest entry when the list is at capacity
   * (LOG_MAX_ENTRIES = 2000).
   * @param {LogEntry} entry - The log entry to append.
   */
  addEntry: (entry) =>
    set((state) => ({
      entries: [...state.entries.slice(-(LOG_MAX_ENTRIES - 1)), boundLogEntry(entry)],
    })),
  /**
   * Empties the log.
   */
  clear: () => set({ entries: [] }),
  /**
   * Replaces the whole entry list.
   *
   * The detached Logs window seeds its store from the history the main process
   * has buffered, so it needs to set the list in one go rather than append to
   * an empty one. The cap still applies: a history longer than
   * LOG_MAX_ENTRIES is trimmed from the front, oldest first.
   * @param {LogEntry[]} entries - The entries the store should hold.
   */
  replaceEntries: (entries) => set({ entries: entries.slice(-LOG_MAX_ENTRIES).map(boundLogEntry) }),
}));
