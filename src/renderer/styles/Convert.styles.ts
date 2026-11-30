import { styled } from '@mui/material/styles';
import { Box, Stack, Typography, Paper, Divider, Button, IconButton } from '@mui/material';
import { SHADOWS } from '../../shared/theme/colors';
import type { ElementType } from 'react';
import type { ConvertResizeEdge } from '../components/types';

/** Unboxed form section: heading + fields stacked with the card gap. @const PageSection */
export const PageSection = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2),
}));

export { AccelAlert, CompatAlert } from './alerts.styles';

export const ActionStack = styled(Stack)({ flexWrap: 'wrap' });

/** Centered loading-spinner container in the media-info preview. @const LoadingBox */
export const LoadingBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  justifyContent: 'center',
  padding: theme.spacing(2),
}));

/** Selected input file shown beside the "change file" and "show preview" buttons. @const SelectedFileRow */
export const SelectedFileRow = styled(Stack)({
  alignItems: 'center',
  flexWrap: 'wrap',
});

/** Selected input file path, allowed to break onto multiple lines. @const SelectedFileName */
export const SelectedFileName = styled(Typography)({
  wordBreak: 'break-all',
});

/** "Show Preview" button shown inline beside the "change file" button. @const ShowPreviewButton */
export const ShowPreviewButton = styled(Button)({});

export const ConvertWorkspaceRoot = styled(Box)(({ theme }) => ({
  position: 'relative',
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: theme.spacing(2),
  width: '100%',
}));

export const LayoutPanel = styled(Paper, {
  shouldForwardProp: (prop) =>
    prop !== '$width' &&
    prop !== '$single' &&
    prop !== '$active' &&
    prop !== '$dragging' &&
    prop !== '$dropTarget' &&
    prop !== '$dragOffset',
})<{
  $width: number;
  $single: boolean;
  $active: boolean;
  $dragging: boolean;
  $dropTarget: boolean;
  $dragOffset: { x: number; y: number };
}>(({ theme, $width, $single, $active, $dragging, $dropTarget, $dragOffset }) => ({
  position: 'relative',
  flexBasis: $single ? '100%' : `${$width}%`,
  flexGrow: 0,
  flexShrink: 1,
  minWidth: 0,
  height: 'auto',
  display: 'flex',
  flexDirection: 'column',
  zIndex: $dragging ? 10 : $active ? 2 : 1,
  boxShadow: $dragging ? theme.shadows[16] : theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_DARK : SHADOWS(theme).SOFT_LIGHT,
  transform: $dragging ? `translate(${$dragOffset.x}px, ${$dragOffset.y}px) scale(1.02)` : 'none',
  opacity: $dragging ? 0.96 : 1,
  outline: $dropTarget ? `${theme.typography.pxToRem(2)} solid ${theme.palette.primary.main}` : 'none',
  outlineOffset: $dropTarget ? theme.spacing(0.5) : 0,
  willChange: $dragging ? 'transform' : 'auto',
  transition: theme.transitions.create(['box-shadow', 'opacity', 'outline-color'], {
    duration: theme.transitions.duration.shortest,
  }),
}));

export const LayoutPanelHeader = styled(Box, {
  shouldForwardProp: (prop) => prop !== '$dragging',
})<{ $dragging: boolean }>(({ theme, $dragging }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
  padding: theme.spacing(1, 2),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  cursor: $dragging ? 'grabbing' : 'grab',
  userSelect: 'none',
  '&:active': { cursor: 'grabbing' },
}));

export const LayoutPanelTitle = styled(Typography)<{ component?: ElementType }>({
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontWeight: 600,
});

export const LayoutPanelHeaderActions = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  flexShrink: 0,
}));

export const LayoutPanelContent = styled(Box)(({ theme }) => ({
  padding: theme.spacing(2),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2),
}));

export const PanelDragHandle = styled(IconButton, {
  shouldForwardProp: (prop) => prop !== '$dragging',
})<{ $dragging: boolean }>(({ theme, $dragging }) => ({
  color: $dragging ? theme.palette.primary.main : theme.palette.text.secondary,
  cursor: $dragging ? 'grabbing' : 'grab',
  '&:active': { cursor: 'grabbing' },
}));

export const ResizeHandle = styled(IconButton, {
  shouldForwardProp: (prop) => prop !== '$edge',
})<{ $edge: ConvertResizeEdge }>(({ theme, $edge }) => {
  const size = theme.typography.pxToRem(12);
  const offset = `-${theme.typography.pxToRem(6)}`;
  const positions: Record<ConvertResizeEdge, object> = {
    e: { right: offset, top: '50%', transform: 'translateY(-50%)' },
    w: { left: offset, top: '50%', transform: 'translateY(-50%)' },
  };
  return {
    position: 'absolute',
    width: size,
    height: size,
    padding: 0,
    borderRadius: theme.shape.borderRadius,
    border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper,
    color: theme.palette.text.secondary,
    cursor: 'ew-resize',
    zIndex: 3,
    '&:hover': { color: theme.palette.primary.main },
    ...positions[$edge],
  };
});

export const PreviewPanel = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2),
}));

export const PreviewHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
}));

export const PreviewDivider = styled(Divider)(({ theme }) => ({
  marginInline: -theme.spacing(2),
}));

export const PreviewSectionTitle = styled(Typography)(({ theme }) => ({
  fontWeight: theme.typography.fontWeightBold,
  marginBottom: theme.spacing(1),
}));

/** Row holding the "view more" / "view less" toggle under the file summary. @const PreviewActionsStack */
export const PreviewActionsStack = styled(Stack)({
  justifyContent: 'center',
});

/**
 * Chevron glyph of the "view more" / "view less" toggle. Rotates 180 degrees
 * while the stream list is expanded.
 * @param {boolean} [$expanded] - True while the stream list is expanded.
 */
export const ChevronIcon = styled(Box, {
  shouldForwardProp: (prop) => prop !== '$expanded',
})<{ $expanded: boolean; component?: ElementType }>(({ theme, $expanded }) => ({
  display: 'inline-flex',
  transform: $expanded ? 'rotate(180deg)' : 'rotate(0deg)',
  transition: theme.transitions.create('transform', { duration: theme.transitions.duration.short }),
}));

/** Inline notice shown under the transcoder selector (BMF availability). @const BmfNoticeText */
export const BmfNoticeText = styled(Typography)<{ component?: ElementType }>(({ theme }) => ({
  marginTop: theme.spacing(0.5),
}));
