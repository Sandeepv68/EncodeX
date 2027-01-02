import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, CircularProgress } from '@mui/material';
import { observeElementRect, useVirtualizer } from '@tanstack/react-virtual';
import type { HistoryListProps } from '../types';
import { HistoryEmptyText, HistoryErrorText, HistoryList as HistoryListBox, HistoryRoot } from '../../styles/History.styles';
import HistoryRow from './HistoryRow';

const FALLBACK_VIEWPORT_HEIGHT = 480;
const HISTORY_ROW_ESTIMATE = 80;
const HISTORY_ROW_GAP = 8;

/**
 * Renders the history entry list with loading, error, and empty states.
 *
 * Delegates row rendering and interactions to `HistoryRow`.
 */
export default function HistoryList({
  entries,
  selectedId,
  thumbnails,
  loadState,
  error,
  onSelect,
  onRemove,
  onLoadThumbnail,
}: HistoryListProps) {
  const { t } = useTranslation();
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => HISTORY_ROW_ESTIMATE,
    overscan: 8,
    gap: HISTORY_ROW_GAP,
    observeElementRect: (instance, callback) =>
      observeElementRect(instance, (rect) => callback({ ...rect, height: rect.height || FALLBACK_VIEWPORT_HEIGHT })),
  });

  const virtualItems = virtualizer.getVirtualItems();
  const rows =
    virtualItems.length > 0
      ? virtualItems
      : entries.map((_, index) => ({ index, key: entries[index]?.id ?? index, start: index * (HISTORY_ROW_ESTIMATE + HISTORY_ROW_GAP) }));
  const totalSize = virtualItems.length > 0 ? virtualizer.getTotalSize() : entries.length * (HISTORY_ROW_ESTIMATE + HISTORY_ROW_GAP);

  return (
    <HistoryRoot ref={parentRef} data-testid="history-scroll">
      <HistoryListBox data-testid="history-list" role={loadState === 'ready' && entries.length > 0 ? 'list' : undefined}>
        {loadState === 'loading' ? <CircularProgress aria-label={t('app.loading')} /> : null}
        {loadState === 'error' ? <HistoryErrorText role="alert">{error ?? t('history.error')}</HistoryErrorText> : null}
        {loadState === 'ready' && entries.length === 0 ? <HistoryEmptyText>{t('history.empty')}</HistoryEmptyText> : null}
        {loadState === 'ready' && entries.length > 0 ? (
          <Box sx={{ position: 'relative', height: totalSize }}>
            {rows.map((virtualRow) => {
              const entry = entries[virtualRow.index];
              if (!entry) return null;
              return (
                <Box
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  ref={virtualizer.measureElement}
                  sx={{ position: 'absolute', top: 0, left: 0, width: '100%', transform: `translateY(${virtualRow.start}px)` }}
                >
                  <HistoryRow
                    entry={entry}
                    selected={entry.id === selectedId}
                    thumbnail={thumbnails[entry.id]}
                    onSelect={onSelect}
                    onRemove={onRemove}
                    onLoadThumbnail={onLoadThumbnail}
                  />
                </Box>
              );
            })}
          </Box>
        ) : null}
      </HistoryListBox>
    </HistoryRoot>
  );
}
