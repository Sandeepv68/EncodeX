import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CircularProgress, InputAdornment, MenuItem, Tooltip } from '@mui/material';
import { faArrowsRotate, faMagnifyingGlass, faTrash } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { HISTORY_FAMILIES, HISTORY_SOURCES, HISTORY_STATUSES } from '../../../shared/history/types';
import type { HistoryFamily, HistorySource, HistoryStatus } from '../../../shared/history/types';
import type { HistoryToolbarProps } from '../types';
import {
  HistoryActionButton,
  HistoryCountText,
  HistoryField,
  HistoryFieldLabel,
  HistorySearchField,
  HistorySearchFieldControl,
  HistorySelect,
  HistoryToolbar as HistoryToolbarContainer,
} from '../../styles/History.styles';
import {
  historyFamilyLabelKey,
  historySortKeys,
  historySortLabelKey,
  historySourceLabelKey,
  historyStatusLabelKey,
  isHistoryFamily,
  isHistorySortKey,
  isHistorySource,
  isHistoryStatus,
} from '../../utils/history';

/**
 * Renders history search, filter, sort, and action controls.
 *
 * Emits query updates and refresh/clear actions to the parent history page.
 */
export default function HistoryToolbar({ query, resultCount, totalCount, onQueryChange, onRefresh, onClear }: HistoryToolbarProps) {
  const { t } = useTranslation();
  const [clearing, setClearing] = useState(false);

  return (
    <HistoryToolbarContainer data-testid="history-toolbar">
      <HistorySearchFieldControl>
        <HistoryFieldLabel htmlFor="history-search-input">{t('history.search')}</HistoryFieldLabel>
        <HistorySearchField
          id="history-search-input"
          size="small"
          value={query.search}
          onChange={(event) => onQueryChange({ search: event.target.value })}
          slotProps={{
            htmlInput: { 'data-testid': 'history-search', 'aria-label': t('history.search') },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <FontAwesomeIcon icon={faMagnifyingGlass} />
                </InputAdornment>
              ),
            },
          }}
        />
      </HistorySearchFieldControl>
      <HistoryField>
        <HistoryFieldLabel id="history-status-label">{t('history.status')}</HistoryFieldLabel>
        <HistorySelect
          labelId="history-status-label"
          value={query.status}
          onChange={(event) => {
            const value = String(event.target.value);
            onQueryChange({ status: isHistoryStatus(value) || value === 'all' ? (value as HistoryStatus | 'all') : 'all' });
          }}
          inputProps={{ 'data-testid': 'history-status-filter', 'aria-label': t('history.status') }}
        >
          <MenuItem value="all">{t('history.allStatuses')}</MenuItem>
          {HISTORY_STATUSES.map((status) => (
            <MenuItem key={status} value={status}>
              {t(historyStatusLabelKey(status))}
            </MenuItem>
          ))}
        </HistorySelect>
      </HistoryField>
      <HistoryField>
        <HistoryFieldLabel id="history-family-label">{t('history.family')}</HistoryFieldLabel>
        <HistorySelect
          labelId="history-family-label"
          value={query.family}
          onChange={(event) => {
            const value = String(event.target.value);
            onQueryChange({ family: isHistoryFamily(value) || value === 'all' ? (value as HistoryFamily | 'all') : 'all' });
          }}
          inputProps={{ 'data-testid': 'history-family-filter', 'aria-label': t('history.family') }}
        >
          <MenuItem value="all">{t('history.allFamilies')}</MenuItem>
          {HISTORY_FAMILIES.map((family) => (
            <MenuItem key={family} value={family}>
              {t(historyFamilyLabelKey(family))}
            </MenuItem>
          ))}
        </HistorySelect>
      </HistoryField>
      <HistoryField>
        <HistoryFieldLabel id="history-source-label">{t('history.source')}</HistoryFieldLabel>
        <HistorySelect
          labelId="history-source-label"
          value={query.source}
          onChange={(event) => {
            const value = String(event.target.value);
            onQueryChange({ source: isHistorySource(value) || value === 'all' ? (value as HistorySource | 'all') : 'all' });
          }}
          inputProps={{ 'data-testid': 'history-source-filter', 'aria-label': t('history.source') }}
        >
          <MenuItem value="all">{t('history.allSources')}</MenuItem>
          {HISTORY_SOURCES.map((source) => (
            <MenuItem key={source} value={source}>
              {t(historySourceLabelKey(source))}
            </MenuItem>
          ))}
        </HistorySelect>
      </HistoryField>
      <HistoryField>
        <HistoryFieldLabel id="history-sort-label">{t('history.sort')}</HistoryFieldLabel>
        <HistorySelect
          labelId="history-sort-label"
          value={query.sort}
          onChange={(event) => {
            const value = String(event.target.value);
            onQueryChange({ sort: isHistorySortKey(value) ? value : 'newest' });
          }}
          inputProps={{ 'data-testid': 'history-sort', 'aria-label': t('history.sort') }}
        >
          {historySortKeys().map((sort) => (
            <MenuItem key={sort} value={sort}>
              {t(historySortLabelKey(sort))}
            </MenuItem>
          ))}
        </HistorySelect>
      </HistoryField>
      <Tooltip title={t('history.refresh')}>
        <HistoryActionButton
          aria-label={t('history.refresh')}
          data-testid="history-refresh"
          onClick={() => {
            setClearing(false);
            onRefresh();
          }}
        >
          {clearing ? <CircularProgress size={16} aria-label={t('app.loading')} /> : <FontAwesomeIcon icon={faArrowsRotate} />}
        </HistoryActionButton>
      </Tooltip>
      <Tooltip title={t('history.clear')}>
        <HistoryActionButton aria-label={t('history.clear')} data-testid="history-clear" onClick={onClear}>
          <FontAwesomeIcon icon={faTrash} />
        </HistoryActionButton>
      </Tooltip>
      <HistoryCountText variant="caption" data-testid="history-count">
        {resultCount === totalCount
          ? t('history.count', { count: totalCount })
          : t('history.filteredCount', { count: resultCount, total: totalCount })}
      </HistoryCountText>
    </HistoryToolbarContainer>
  );
}
