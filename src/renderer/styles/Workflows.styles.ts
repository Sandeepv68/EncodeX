/**
 * @fileoverview Styled building blocks for the Workflows editor.
 *
 * All sizing and colours come from the MUI theme so the editor follows the
 * active palette and passes the renderer's strict style lint rules.
 */

import { alpha, styled } from '@mui/material/styles';
import { Box, Button, Chip, Divider, IconButton, LinearProgress, Paper, Stack, Tabs, Typography } from '@mui/material';
import type { Theme } from '@mui/material/styles';
import type { WorkflowRunStatus } from '../../shared/workflows/types';
import { WORKFLOW_RUN_STATUS } from '../../shared/workflows/types';
import { SHADOWS } from '../../shared/theme/colors';
import type { WorkflowStatusProps, KindBadgeProps, RunDetailProps } from './Workflows.styles.types';

/** Resolves a run status to a palette colour. */
export function statusColor(theme: Theme, status?: WorkflowRunStatus): string {
  switch (status) {
    case WORKFLOW_RUN_STATUS.RUNNING:
      return theme.palette.info.main;
    case WORKFLOW_RUN_STATUS.SUCCEEDED:
      return theme.palette.success.main;
    case WORKFLOW_RUN_STATUS.FAILED:
      return theme.palette.error.main;
    case WORKFLOW_RUN_STATUS.CANCELLED:
      return theme.palette.warning.main;
    default:
      return theme.palette.text.secondary;
  }
}

/** Resting soft drop shadow shared by every Workflows card. */
function softShadow(theme: Theme): string {
  return theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_DARK : SHADOWS(theme).SOFT_LIGHT;
}

/** Full-height column containing the toolbar, editor grid, and console. */
export const EditorLayout = styled(Stack)(({ theme }) => ({
  flex: 1,
  minHeight: 0,
  gap: theme.spacing(2),
}));

/** Top-level editor grid: node library and canvas. */
export const EditorGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: `minmax(${theme.spacing(24)}, ${theme.spacing(30)}) minmax(0, 1fr)`,
  gap: theme.spacing(2),
  flex: 1,
  minHeight: 0,
  [theme.breakpoints.down('md')]: {
    gridTemplateColumns: 'minmax(0, 1fr)',
  },
}));

/** Shared panel chrome for the palette, inspector, and bottom console. */
export const EditorPanel = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  minHeight: 0,
  overflow: 'auto',
  boxShadow: softShadow(theme),
}));

/** Tabs for the merged inspector/console card with contrast-safe labels. */
export const DetailTabs = styled(Tabs)(({ theme }) => ({
  '& .MuiTab-root': { color: theme.palette.text.secondary },
  '& .MuiTab-root.Mui-selected': { color: theme.palette.text.primary },
}));

/**
 * One tab's content inside the merged inspector/console card. Inactive panels
 * stay mounted but `hidden`; the explicit `&[hidden]` rule is required because
 * the `display: flex` below would otherwise beat the user agent's
 * `[hidden] { display: none }` style.
 */
export const DetailTabPanel = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  minHeight: 0,
  '&[hidden]': { display: 'none' },
}));

/** Canvas wrapper that gives React Flow a definite height. */
export const CanvasPanel = styled(Paper)(({ theme }) => ({
  position: 'relative',
  flex: 1,
  minHeight: theme.spacing(40),
  overflow: 'hidden',
  display: 'flex',
  boxShadow: softShadow(theme),
}));

/**
 * Full-size surface required by React Flow, and the theme bridge for every
 * colour React Flow paints.
 *
 * React Flow v13 themes its own chrome with the CSS `light-dark()` function,
 * which resolves against the operating system preference rather than the
 * palette the user picked in Settings - so a dark app theme still rendered a
 * light canvas, a white minimap, and white zoom controls. The canvas is
 * therefore pinned to the app theme: `color-scheme` decides how the library's
 * `light-dark()` defaults resolve, and the `--xy-*` variables bind the
 * remaining surfaces to the app palette so the canvas matches the surrounding
 * cards rather than React Flow's neutral greys.
 *
 * The node variables drop React Flow's built-in node card: it paints a white
 * surface, border, radius, and hover shadow behind
 * `react-flow__node-input` / `-output`, which showed up as a white frame
 * around the custom nodes. The layout bits React Flow hard-codes (padding,
 * width, font size, text alignment) are reset by the class override below.
 */
export const CanvasSurface = styled(Box)(({ theme }) => ({
  width: '100%',
  height: '100%',
  colorScheme: theme.palette.mode,
  '--xy-background-color': theme.palette.background.paper,
  '--xy-background-pattern-color': alpha(theme.palette.text.primary, 0.25),
  '--xy-edge-stroke': alpha(theme.palette.text.primary, 0.4),
  '--xy-edge-stroke-selected': theme.palette.primary.main,
  '--xy-edge-label-background-color': theme.palette.background.paper,
  '--xy-edge-label-color': theme.palette.text.primary,
  '--xy-connectionline-stroke': theme.palette.primary.main,
  '--xy-handle-background-color': theme.palette.text.secondary,
  '--xy-handle-border-color': theme.palette.background.paper,
  '--xy-minimap-background-color': theme.palette.background.paper,
  '--xy-minimap-mask-background-color': alpha(theme.palette.text.primary, 0.12),
  '--xy-minimap-node-background-color': alpha(theme.palette.primary.main, 0.65),
  '--xy-minimap-node-stroke-color': 'transparent',
  '--xy-controls-button-background-color': theme.palette.background.paper,
  '--xy-controls-button-background-color-hover': theme.palette.action.hover,
  '--xy-controls-button-color': theme.palette.text.primary,
  '--xy-controls-button-color-hover': theme.palette.text.primary,
  '--xy-controls-button-border-color': theme.palette.divider,
  '--xy-selection-background-color': alpha(theme.palette.primary.main, 0.12),
  '--xy-selection-border': `${theme.typography.pxToRem(1)} dotted ${alpha(theme.palette.primary.main, 0.6)}`,
  '--xy-node-background-color': 'transparent',
  '--xy-node-border': 'none',
  '--xy-node-border-radius': theme.typography.pxToRem(0),
  '--xy-node-color': 'inherit',
  '--xy-node-boxshadow-hover': 'none',
  '--xy-node-boxshadow-selected': 'none',
  '& .react-flow__node-input, & .react-flow__node-output, & .react-flow__node-default, & .react-flow__node-group': {
    padding: 0,
    width: 'auto',
    fontSize: 'inherit',
    textAlign: 'initial',
  },
}));

/** Drawer title row. */
export const DrawerHeader = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(2),
  padding: theme.spacing(2),
}));

/** Drawer action row. */
export const DrawerActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  gap: theme.spacing(1),
  paddingInline: theme.spacing(2),
}));

/** Card surface that groups the Workflows toolbar actions. */
export const ToolbarCard = styled(Paper)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(2),
  borderRadius: theme.spacing(1.5),
  boxShadow: softShadow(theme),
}));

/** Right-aligned validation and dirty status badges in the toolbar card. */
export const ToolbarStatus = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginInlineStart: 'auto',
}));

/** Outlined icon-only toolbar action. */
export const ToolbarIconButton = styled(IconButton)(({ theme }) => ({
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  '&:hover': {
    borderColor: theme.palette.mode === 'dark' ? theme.palette.grey[500] : theme.palette.grey[600],
  },
}));

/** Panel heading. */
export const PanelTitle = styled(Typography)(({ theme }) => ({
  fontWeight: theme.typography.fontWeightMedium,
  fontSize: theme.typography.subtitle1.fontSize,
  lineHeight: theme.typography.subtitle1.lineHeight,
}));

/** Muted helper text under headings. */
export const PanelHint = styled(Typography)(({ theme }) => ({
  color: theme.palette.text.secondary,
  fontSize: theme.typography.pxToRem(12),
}));

/** A single draggable palette entry. */
export const PaletteItem = styled(Button)(({ theme }) => ({
  justifyContent: 'flex-start',
  gap: theme.spacing(1),
  textTransform: 'none',
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.spacing(1),
  padding: theme.spacing(1),
  cursor: 'grab',
  '&:active': { cursor: 'grabbing' },
}));

/** Grip affordance inside a draggable library entry. */
export const LibraryDragHandle = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  color: theme.palette.text.secondary,
}));

/** Node-kind glyph inside a library entry. */
export const LibraryItemIcon = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  color: theme.palette.text.secondary,
  flexShrink: 0,
}));

/** Truncating label inside a draggable library entry. */
export const LibraryItemLabel = styled('span')(({ theme }) => ({
  flex: 1,
  minWidth: 0,
  textAlign: 'left',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontSize: theme.typography.body2.fontSize,
  lineHeight: theme.typography.body2.lineHeight,
}));

/** Small icon-button drag handle for stage rows. */
export const StageDragHandle = styled(IconButton)(({ theme }) => ({
  cursor: 'grab',
  color: theme.palette.text.secondary,
  padding: theme.spacing(0.5),
  '&:active': { cursor: 'grabbing' },
}));

/** Flex wrapper that lets a text field shrink inside a library row. */
export const LibraryField = styled(Box)(({ theme }) => ({
  flex: 1,
  minWidth: theme.spacing(8),
  display: 'flex',
}));

/** Divider separating the node palette from the stage list. */
export const LibraryDivider = styled(Divider)({
  margin: 0,
  flexShrink: 0,
});

/** Titled group of library rows inside the merged node and stage card. */
export const LibrarySection = styled(Stack)(({ theme }) => ({
  flexDirection: 'column',
  gap: theme.spacing(0.5),
}));

/** Card used by every custom React Flow node. */
export const NodeCard = styled(Paper, {
  shouldForwardProp: (prop) => prop !== '$selected' && prop !== '$status' && prop !== '$hasIssue',
})<WorkflowStatusProps>(({ theme, $selected, $status, $hasIssue }) => ({
  minWidth: theme.spacing(18),
  padding: theme.spacing(1.25),
  border: `${theme.typography.pxToRem(2)} solid ${
    $hasIssue ? theme.palette.error.main : $selected ? theme.palette.primary.main : alpha(statusColor(theme, $status), 0.6)
  }`,
  borderRadius: theme.spacing(1),
  backgroundColor: theme.palette.background.paper,
  boxShadow: softShadow(theme),
}));

/** Node heading row. */
export const NodeHeader = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
}));

/** Small status/issue chip rendered inside nodes and run rows. */
export const StatusChip = styled(Chip, {
  shouldForwardProp: (prop) => prop !== '$status',
})<WorkflowStatusProps>(({ theme, $status }) => ({
  height: theme.typography.pxToRem(22),
  fontSize: theme.typography.pxToRem(11),
  color: statusColor(theme, $status),
  borderColor: statusColor(theme, $status),
}));

export const IssueCountChip = styled(Chip)(({ theme }) => ({
  '&.MuiChip-colorError': {
    color: theme.palette.mode === 'dark' ? theme.palette.error.light : theme.palette.error.dark,
    backgroundColor: alpha(theme.palette.error.main, 0.18),
  },
}));

/** Solid info badge for the unsaved-changes indicator. */
export const UnsavedChip = styled(Chip)(({ theme }) => ({
  '&.MuiChip-colorInfo': {
    color: theme.palette.info.contrastText,
    backgroundColor: theme.palette.info.main,
  },
}));

/** One validation issue row in the bottom console. */
export const IssueRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: theme.spacing(1),
  paddingBlock: theme.spacing(0.5),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
}));

/** One saved workflow row in the library drawer. */
export const LibraryRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
  paddingBlock: theme.spacing(0.5),
}));

/** One stage entry: drag handle, kind icon, rename field, and status chip. */
export const StageItem = styled(Stack)({
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: 0,
});

/** Row that right-aligns the stage status chip under the rename field. */
export const StageStatusRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  justifyContent: 'flex-end',
  gap: theme.spacing(1),
  paddingBottom: theme.spacing(0.5),
}));

export const LibraryActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(0.5),
}));

/** Run progress bar with a theme-derived accent. */
export const RunProgress = styled(LinearProgress)(({ theme }) => ({
  height: theme.typography.pxToRem(6),
  borderRadius: theme.spacing(0.5),
}));

/** Code-tagged issue label. */
export const IssueCode = styled(Typography)(({ theme }) => ({
  fontFamily: 'monospace',
  fontSize: theme.typography.pxToRem(11),
  color: theme.palette.mode === 'dark' ? theme.palette.error.light : theme.palette.error.dark,
}));

/** Small kind badge shown in node headers. */
export const KindBadge = styled(Typography, {
  shouldForwardProp: (prop) => prop !== '$code',
})<KindBadgeProps>(({ theme }) => ({
  color: theme.palette.text.secondary,
  fontSize: theme.typography.pxToRem(11),
}));

/** Vertical grouping inside the run console. */
export const ConsoleSection = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(0.75),
}));

/** Horizontal run-action row. */
export const RunControlRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

/** Runtime override field with its adjacent action buttons. */
export const RuntimeInputRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
  [theme.breakpoints.down('sm')]: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
}));

/** One stage/status pair in the run timeline. */
export const TimelineRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
  paddingBlock: theme.spacing(0.5),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
}));

/** Named run detail such as output path or failure text. */
export const DetailRow = styled(Stack, {
  shouldForwardProp: (prop) => prop !== '$error',
})<RunDetailProps>(({ theme, $error }) => ({
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: theme.spacing(1),
  color: $error ? theme.palette.error.main : theme.palette.text.primary,
  fontSize: theme.typography.pxToRem(12),
}));

/** One timestamped entry in the run event log. */
export const EventRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: theme.spacing(1),
  paddingBlock: theme.spacing(0.5),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
}));

/** Monospaced timestamp column in the event log. */
export const EventTime = styled(Typography)(({ theme }) => ({
  fontFamily: 'monospace',
  fontSize: theme.typography.pxToRem(11),
  color: theme.palette.text.secondary,
  whiteSpace: 'nowrap',
}));
