import { alpha, styled } from '@mui/material/styles';
import { Box, Typography, Select, Paper, TextField, IconButton } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { COLORS, SHADOWS } from '../../shared/theme/colors';
import type { ElementType } from 'react';

export const LogsRoot = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
  overflow: 'hidden',
});

export const LogsHeader = styled(Paper)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(2),
  position: 'sticky',
  top: 0,
  zIndex: 2,
  marginBottom: theme.spacing(1),
  flexShrink: 0,
  padding: theme.spacing(1.5),
  backgroundColor: theme.palette.background.paper,
  boxShadow: theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_DARK : SHADOWS(theme).SOFT_LIGHT,
}));

export const FilterSelect = styled(Select)(({ theme }) => ({
  minWidth: theme.typography.pxToRem(100),
  height: theme.typography.pxToRem(28),
}));
export const LogActionButton = styled(IconButton)(({ theme }) => ({
  width: theme.typography.pxToRem(28),
  height: theme.typography.pxToRem(28),
  padding: 0,
}));

/**
 * Free-text search input in the logs header. It grows into the free space
 * between the level filter and the action buttons, but stops widening past its
 * max width so the header stays readable on wide windows.
 */
export const SearchField = styled(TextField)(({ theme }) => ({
  flex: 1,
  minWidth: theme.typography.pxToRem(160),
  maxWidth: theme.typography.pxToRem(420),
  '& .MuiInputBase-root': {
    height: theme.typography.pxToRem(28),
    fontSize: theme.typography.pxToRem(13),
    boxShadow: theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_DARK : SHADOWS(theme).SOFT_LIGHT,
  },
  '& .MuiOutlinedInput-input': {
    padding: `0 ${theme.spacing(1)}`,
  },
}));

/** Magnifier glyph shown at the start of the search input. */
export const SearchIcon = styled(FontAwesomeIcon)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(14),
  color: theme.palette.text.secondary,
}));

/** Entry counter caption, pushed to the far right of the header row. */
export const EntryCount = styled(Typography)(({ theme }) => ({
  marginInlineStart: 'auto',
  fontWeight: 600,
  textShadow: `0 ${theme.typography.pxToRem(1)} ${theme.typography.pxToRem(2)} ${alpha(theme.palette.common.black, theme.palette.mode === 'dark' ? 0.4 : 0.15)}`,
}));

export const LogsBody = styled(Box)(({ theme }) => ({
  flex: 1,
  minHeight: 0,
  overflow: 'auto',
  backgroundColor: COLORS.log.background,
  color: COLORS.log.text,
  fontFamily: 'monospace',
  fontSize: theme.typography.pxToRem(12),
  padding: theme.spacing(1),
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-all',
}));

export const NoEntriesText = styled(Typography)(({ theme }) => ({
  color: COLORS.log.muted,
  padding: theme.spacing(1),
}));

export const LogEntryRow = styled(Box)({ lineHeight: 1.5 });

/** Transparent spacer row keeping the windowed list's scrollbar proportional. */
export const LogsSpacer = styled(Box, { shouldForwardProp: (prop) => prop !== '$height' })<{ $height: number }>(({ $height }) => ({
  height: $height,
}));

export const TimestampSpan = styled('span')({ color: COLORS.log.muted });

export const LevelSpan = styled('span', {
  shouldForwardProp: (prop) => prop !== '$color',
})<{ $color: string }>(({ $color }) => ({ color: $color }));
export const LevelBadge = styled('span', {
  shouldForwardProp: (prop) => prop !== '$color',
})<{ $color: string }>(({ theme, $color }) => ({
  display: 'inline-block',
  padding: `0 ${theme.spacing(1)}`,
  borderRadius: theme.shape.borderRadius,
  color: theme.palette.common.white,
  backgroundColor: $color,
  fontSize: theme.typography.pxToRem(11),
  fontWeight: 700,
  lineHeight: 1.6,
}));

export const SourceSpan = styled('span')({ color: COLORS.log.muted });

export const LogActionIcon = styled(FontAwesomeIcon)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(20),
}));

/** Fixed-height panel showing the mutating-operation audit trail above the log body. */
export const AuditPanel = styled(Paper)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.5),
  marginBottom: theme.spacing(1),
  flexShrink: 0,
  maxHeight: theme.typography.pxToRem(180),
  overflow: 'auto',
  padding: theme.spacing(1.5),
  boxShadow: theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_DARK : SHADOWS(theme).SOFT_LIGHT,
}));

/** One audit-trail row. */
export const AuditRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'baseline',
  gap: theme.spacing(1),
  fontFamily: 'monospace',
  fontSize: theme.typography.pxToRem(12),
  overflow: 'hidden',
}));

/** The tool name in an audit row, emphasized and truncated. */
export const AuditTool = styled('span')({ fontWeight: 600, whiteSpace: 'nowrap' });

/** A tinted status chip in an audit row. */
export const AuditStatus = styled('span', {
  shouldForwardProp: (prop) => prop !== '$ok',
})<{ $ok: boolean }>(({ theme, $ok }) => ({
  color: $ok ? theme.palette.success.main : theme.palette.error.main,
  whiteSpace: 'nowrap',
}));

/** Muted detail text in an audit row (digest, timestamp, error). */
export const AuditMuted = styled('span')({ color: COLORS.log.muted, whiteSpace: 'nowrap' });

/** Header row of the audit panel: title, entry count, and the clear button. @const AuditHeader */
export const AuditHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

/** Audit panel title, growing to fill the free space of its header row. @const AuditTitle */
export const AuditTitle = styled(Typography)<{ component?: ElementType }>({
  flex: 1,
});
