/**
 * @fileoverview Styled building blocks for the Workflows editor.
 *
 * All sizing and colours come from the MUI theme so the editor follows the
 * active palette and passes the renderer's strict style lint rules.
 */

import { alpha, keyframes, styled } from '@mui/material/styles';
import {
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  LinearProgress,
  List,
  Paper,
  Select,
  Stack,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import type { Theme } from '@mui/material/styles';
import type { ElementType } from 'react';
import type { WorkflowRunStatus } from '../../shared/workflows/types';
import { WORKFLOW_RUN_STATUS } from '../../shared/workflows/types';
import { SHADOWS, WORKFLOW_COLORS } from '../../shared/theme/colors';
import type { WorkflowStatusProps, RunDetailProps } from './Workflows.styles.types';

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

/**
 * Stroke colour of an edge whose source has not finished yet.
 *
 * The canvas paints the edge paths from the `--xy-edge-stroke` variable, and
 * the arrow head of that edge is painted from the same colour, so the two are
 * resolved through this helper to stay in step.
 * @param {Theme} theme - The active MUI theme.
 * @returns {string} The translucent stroke colour of a pending edge.
 */
export function pendingEdgeColor(theme: Theme): string {
  return alpha(theme.palette.text.primary, 0.4);
}

/** Full-height column containing the toolbar, editor grid, and console. */
export const EditorLayout = styled(Stack)(({ theme }) => ({
  flex: 1,
  minHeight: 0,
  gap: theme.spacing(2),
}));

/**
 * Top-level editor grid: node library and canvas.
 *
 * The library and the canvas keep the same place in the tree in both layouts,
 * so the library is never unmounted while it changes shape. The grid places
 * them instead: the vertical layout gives the library its own column beside
 * the canvas, the horizontal layout stacks them so the library sits above the
 * canvas.
 *
 * `$collapsed` narrows the library column to a slim icon rail. The rail is
 * exactly as wide as an icon entry plus the panel padding on both sides, so
 * every entry keeps the same inset from the edges of the card.
 */
export const EditorGrid = styled(Box, {
  shouldForwardProp: (prop) => prop !== '$collapsed' && prop !== '$layout',
})<{ $collapsed?: boolean; $layout?: 'vertical' | 'horizontal' }>(({ theme, $collapsed, $layout }) => ({
  display: 'grid',
  gridTemplateColumns:
    $layout === 'horizontal'
      ? 'minmax(0, 1fr)'
      : $collapsed
        ? `${theme.spacing(7.5)} minmax(0, 1fr)`
        : `${theme.spacing(28)} minmax(0, 1fr)`,
  // One column stacks the library above the canvas, two columns put it beside
  // the canvas.
  gridTemplateRows: $layout === 'horizontal' ? 'auto minmax(0, 1fr)' : 'minmax(0, 1fr)',
  gap: theme.spacing(2),
  flex: 1,
  minHeight: 0,
  // The canvas keeps a minimum height of its own, so the grid clips it
  // rather than letting it bleed over the panel below.
  overflow: 'hidden',
  // Both columns are fixed lengths so the library can slide between the rail
  // and the full card instead of snapping.
  transition: `grid-template-columns ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}`,
  [theme.breakpoints.down('md')]: {
    gridTemplateColumns: 'minmax(0, 1fr)',
  },
}));

/**
 * Shared panel chrome for the palette, inspector, and bottom console.
 *
 * `$collapsed` tightens the padding and spacing so the panel reads as a slim
 * icon rail next to the canvas, and centres the icon-only entries in it.
 */
export const EditorPanel = styled(Paper, {
  shouldForwardProp: (prop) => prop !== '$collapsed',
})<{ $collapsed?: boolean }>(({ theme, $collapsed }) => ({
  padding: theme.spacing(2),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  minHeight: 0,
  overflow: 'auto',
  boxShadow: softShadow(theme),
  transition: `padding ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}, gap ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}`,
  ...($collapsed
    ? {
        padding: theme.spacing(1),
        gap: theme.spacing(1),
        alignItems: 'center',
      }
    : {}),
}));

/**
 * Entrance animation for the library card when it changes layout.
 *
 * The vertical library slides in from the side it sits on and the horizontal
 * one drops in from above, so the switch reads as the card moving to its new
 * place rather than as a repaint.
 */
const libraryVerticalEnter = keyframes`
  from { opacity: 0; transform: translate3d(-6%, 0, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
`;

const libraryHorizontalEnter = keyframes`
  from { opacity: 0; transform: translate3d(0, -14%, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
`;

/**
 * Entrance animation for a single library entry.
 *
 * Each layout gets its own keyframes so the staggered entrance replays when
 * the library changes layout: the browser restarts an animation when its name
 * changes.
 */
const libraryItemEnterVertical = keyframes`
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
`;

const libraryItemEnterHorizontal = keyframes`
  from { opacity: 0; transform: scale(0.8) translate3d(0, -4%, 0); }
  to { opacity: 1; transform: scale(1) translate3d(0, 0, 0); }
`;

/** Delay added per entry so the library buttons appear one after another. */
const LIBRARY_STAGGER_MS = 35;

/** Longest delay the staggered entrance waits before the last entry shows. */
const LIBRARY_STAGGER_MAX_MS = 400;

/**
 * Entrance delay of one library entry.
 *
 * The delay grows with the entry's position, but it is capped so a long
 * palette does not keep its last entries hidden for seconds.
 * @param {number} index - Position of the entry in the palette.
 * @returns {number} The delay in milliseconds.
 */
function libraryStaggerDelay(index: number): number {
  return Math.min(index * LIBRARY_STAGGER_MS, LIBRARY_STAGGER_MAX_MS);
}

/**
 * The node library card.
 *
 * In the vertical layout it fills the whole height of the editor grid, so the
 * palette always has the full column to itself and never needs a scrollbar of
 * its own. In the horizontal layout it becomes a single row above the canvas.
 *
 * The horizontal card is a strip of actions like the toolbar above it, so it
 * keeps the toolbar's padding: the two rows share their edges, and the first
 * entry of the library lines up with the first button of the toolbar.
 *
 * The card stays mounted while the layout changes, so the grid moves it
 * instead of remounting it. The layout decides which entrance animation runs,
 * and the animation name is what makes the browser replay it.
 */
export const LibraryCard = styled(EditorPanel, {
  shouldForwardProp: (prop) => prop !== '$collapsed' && prop !== '$layout',
})<{ $collapsed?: boolean; $layout?: 'vertical' | 'horizontal' }>(({ theme, $collapsed, $layout }) => ({
  ...($layout === 'horizontal'
    ? {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing(1),
        padding: theme.spacing(2),
        overflowX: 'auto',
        overflowY: 'hidden',
        minHeight: 'unset',
        flexShrink: 0,
        animation: `${libraryHorizontalEnter} ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}`,
      }
    : {
        animation: `${libraryVerticalEnter} ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}`,
      }),
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
  ...($layout === 'horizontal' && $collapsed
    ? {
        gap: theme.spacing(0.5),
        padding: theme.spacing(2),
      }
    : {}),
}));

/**
 * Tabs for the merged inspector/console card with contrast-safe labels.
 *
 * The strip keeps one page padding of breathing room below it, so the console
 * content starts at the same inset the page itself uses.
 *
 * The tabs follow the same treatment as the queue tabs on the Batch Queue
 * page: they use MUI's `inherit` text colour so the theme's own colours apply
 * instead of the primary tint (which sits just under the 4.5:1 contrast ratio
 * axe requires), and the unselected tabs keep full opacity. `&&&` outranks
 * the library's own `.MuiTab-textColorInherit` rules whatever the injection
 * order.
 *
 * The tabs carry an icon next to the label. MUI grows a tab that has both an
 * icon and a label to a 72px minimum height, so the height and padding are
 * pinned back below to the values a plain label-only tab uses.
 */
export const DetailTabs = styled(Tabs)(({ theme }) => ({
  minWidth: 0,
  flex: 1,
  '&&& .MuiTab-root': {
    minWidth: theme.typography.pxToRem(140),
    // MUI grows a tab that carries both an icon and a label to a 72px
    // minimum height, which would make this strip taller than the queue
    // tabs. The height and padding are pinned back to the values a plain
    // label-only tab uses, so the strip matches the queue tabs exactly.
    minHeight: theme.typography.pxToRem(48),
    padding: theme.spacing(1.5, 2),
    whiteSpace: 'nowrap',
    opacity: 1,
    color: theme.palette.text.secondary,
    textTransform: 'none',
  },
  '&&& .MuiTab-root.Mui-selected': {
    color: theme.palette.text.primary,
    fontWeight: theme.typography.fontWeightBold,
  },
  '&&& .MuiTab-root svg': { fontSize: theme.typography.pxToRem(16) },
}));

/**
 * Header row of the merged inspector/console card.
 *
 * The tabs take the free space of the row and the minimize button sits at its
 * inline end, so the control that collapses the card is where the eye
 * expects it. The minimized card drops the row's bottom margin, because its
 * body is gone and the strip has to sit as close to the canvas as it can.
 */
export const DetailTabBar = styled(Stack, {
  shouldForwardProp: (prop) => prop !== '$minimized',
})<{ $minimized?: boolean }>(({ theme, $minimized }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginBottom: $minimized ? 0 : theme.spacing(2),
  [theme.breakpoints.up('sm')]: {
    marginBottom: $minimized ? 0 : theme.spacing(3),
  },
}));

/**
 * Row of compact tab buttons shown while the card is minimized.
 *
 * The full tab strip is tall: a tab carries a 48px minimum height and the
 * underline that marks the selected one. The minimized card trades that for
 * two plain icon-and-text buttons, which keeps the strip to a single line so
 * the canvas gets the height back.
 */
export const DetailTabButtons = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  minWidth: 0,
  flex: 1,
}));

/**
 * One compact tab button of the minimized card.
 *
 * It is an ordinary button with an icon and a label, so the two entries read
 * as actions rather than as the underline tabs of the expanded card.
 */
export const DetailTabButton = styled(Button)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  minHeight: 0,
  padding: theme.spacing(0.5, 1),
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.spacing(1),
  color: theme.palette.text.secondary,
  fontSize: theme.typography.body2.fontSize,
  lineHeight: theme.typography.body2.lineHeight,
  textTransform: 'none',
  '&:hover': {
    backgroundColor: theme.palette.action.hover,
  },
  '&[aria-selected="true"]': {
    color: theme.palette.text.primary,
    fontWeight: theme.typography.fontWeightBold,
  },
  '& svg': { fontSize: theme.typography.pxToRem(14) },
}));

/**
 * Collapsible body of the merged inspector/console card.
 *
 * The body collapses through a `0fr` grid row, so the card shrinks to its
 * header whether the panel inside it is one line tall or a full console, and
 * the transition runs without the card having to know its height.
 */
export const DetailContent = styled(Box, {
  shouldForwardProp: (prop) => prop !== '$minimized',
})<{ $minimized?: boolean }>(({ theme, $minimized }) => ({
  display: 'grid',
  gridTemplateRows: $minimized ? '0fr' : '1fr',
  transition: `grid-template-rows ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}`,
  minHeight: 0,
  '& > *': {
    overflow: 'hidden',
    minHeight: 0,
  },
  '@media (prefers-reduced-motion: reduce)': {
    transition: 'none',
  },
}));

/** Stacks the tab panels inside the collapsible body of the detail card. */
export const DetailContentBody = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  minHeight: 0,
}));

/** Outlined icon-only button that collapses and restores the detail card. */
export const DetailMinimizeButton = styled(IconButton)(({ theme }) => ({
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  color: theme.palette.text.secondary,
  flexShrink: 0,
  '&:hover': {
    borderColor: theme.palette.mode === 'dark' ? theme.palette.grey[500] : theme.palette.grey[600],
  },
}));

/**
 * Card that holds the detail tabs and the panel they switch between.
 *
 * The minimized card drops to the padding of a single row, so the canvas
 * gets the height the strip would otherwise take.
 */
export const DetailPanel = styled(EditorPanel, {
  shouldForwardProp: (prop) => prop !== '$minimized',
})<{ $minimized?: boolean }>(({ theme, $minimized }) => ({
  gap: 0,
  marginBottom: theme.spacing(2),
  ...($minimized
    ? {
        padding: theme.spacing(0.5),
        marginBottom: theme.spacing(1),
      }
    : {}),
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
  '--xy-edge-stroke': pendingEdgeColor(theme),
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

export const WorkflowEdgeToolbar = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(0.25),
  padding: theme.spacing(0.25),
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.spacing(1),
  backgroundColor: theme.palette.background.paper,
  boxShadow: theme.shadows[4],
  pointerEvents: 'all',
}));

export const WorkflowEdgeReroutePanel = styled(WorkflowEdgeToolbar)(({ theme }) => ({
  flexWrap: 'wrap',
  gap: theme.spacing(0.5),
  padding: 0,
  maxWidth: theme.spacing(48),
  border: 'none',
  backgroundColor: 'transparent',
  boxShadow: 'none',
}));

export const WorkflowEdgeSelectLabel = styled(Typography)(({ theme }) => ({
  color: theme.palette.text.secondary,
  fontSize: theme.typography.pxToRem(11),
}));

export const WorkflowEdgeSelect = styled(Select)(({ theme }) => ({
  minWidth: theme.spacing(16),
  maxWidth: theme.spacing(22),
  '& .MuiSelect-select': {
    padding: theme.spacing(0.5, 1),
    fontSize: theme.typography.pxToRem(12),
  },
}));

/** Drawer title row. */
export const DrawerHeader = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(2),
  padding: theme.spacing(2),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
}));

/** Drawer panel title matching modal dialog titles. */
export const DrawerTitle = styled(Typography)({
  fontWeight: 600,
}) as typeof Typography;

/** Drawer action row. */
export const DrawerActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(2),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
}));

/** Scrollable body of the library drawer below the action bar. */
export const DrawerBody = styled(Box)(({ theme }) => ({
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  backgroundColor: theme.palette.background.default,
}));

/** Fixed width of the saved-workflows drawer, in pixels. */
const LIBRARY_DRAWER_WIDTH_PX = 360;

/** Right-hand drawer that lists the saved workflows. */
export const LibraryDrawer = styled(Drawer)(({ theme }) => ({
  '& .MuiDrawer-paper': {
    width: theme.typography.pxToRem(LIBRARY_DRAWER_WIDTH_PX),
    maxWidth: '100vw',
    boxSizing: 'border-box',
  },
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
export const PanelTitle = styled(Typography)<{ component?: ElementType }>(({ theme }) => ({
  fontWeight: 700,
  fontSize: theme.typography.subtitle1.fontSize,
  lineHeight: theme.typography.subtitle1.lineHeight,
}));

/**
 * Header row of the node library.
 *
 * The library actions sit at the inline end of this row, so the controls that
 * reshape the library are always where the eye expects them. In the collapsed
 * rail the title is dropped and the actions centre themselves in the narrow
 * column.
 *
 * The bottom rule is drawn flush with the card edges: the row cancels the
 * panel padding with negative inline margins and puts that padding back on
 * its own content, so the rule spans the whole card while the title and the
 * actions stay aligned with the content underneath them. The horizontal
 * layout has no rule of its own, because the library there is a single strip
 * of icons rather than a stacked column.
 */
export const LibraryHeader = styled(Stack, {
  shouldForwardProp: (prop) => prop !== '$collapsed' && prop !== '$layout',
})<{ $collapsed?: boolean; $layout?: 'vertical' | 'horizontal' }>(({ theme, $collapsed, $layout }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: $collapsed ? 'center' : 'space-between',
  gap: theme.spacing(1),
  flexShrink: 0,
  alignSelf: $layout === 'horizontal' ? 'center' : 'stretch',
  marginInline: $layout === 'horizontal' ? 0 : $collapsed ? theme.spacing(-1) : theme.spacing(-2),
  paddingInline: $layout === 'horizontal' ? 0 : $collapsed ? theme.spacing(1) : theme.spacing(2),
  paddingBottom: $layout === 'horizontal' ? 0 : theme.spacing(1),
  borderBottom: $layout === 'horizontal' ? 'none' : `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  transition: `margin ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}, padding ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}`,
}));

/**
 * Group of library actions (condense toggle and layout switch).
 *
 * The vertical rail stacks the actions so they fit the narrow column, while
 * the wider layouts keep them side by side.
 */
export const LibraryHeaderActions = styled(Stack, {
  shouldForwardProp: (prop) => prop !== '$layout' && prop !== '$collapsed',
})<{ $layout?: 'vertical' | 'horizontal'; $collapsed?: boolean }>(({ theme, $layout, $collapsed }) => ({
  flexDirection: $layout === 'horizontal' || !$collapsed ? 'row' : 'column',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  flexShrink: 0,
}));

/** Outlined icon-only toggle that collapses and expands the library. */
export const LibraryToggleButton = styled(IconButton, {
  shouldForwardProp: (prop) => prop !== '$index' && prop !== '$layout',
})<{ $index?: number; $layout?: 'vertical' | 'horizontal' }>(({ theme, $index, $layout }) => ({
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  flexShrink: 0,
  transition: `transform ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}`,
  '&:hover': {
    borderColor: theme.palette.mode === 'dark' ? theme.palette.grey[500] : theme.palette.grey[600],
  },
  animation: `${$layout === 'horizontal' ? libraryItemEnterHorizontal : libraryItemEnterVertical} ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut} both`,
  animationDelay: `${libraryStaggerDelay($index ?? 0)}ms`,
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
}));

/**
 * Header row of one library section: title plus optional hint icon.
 *
 * `$collapsed` centres the title and its hint icon in the icon rail.
 */
export const LibrarySectionHeader = styled(Stack, {
  shouldForwardProp: (prop) => prop !== '$collapsed' && prop !== '$layout',
})<{ $collapsed?: boolean; $layout?: 'vertical' | 'horizontal' }>(({ theme, $collapsed, $layout }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  minWidth: 0,
  width: $layout === 'horizontal' ? 'auto' : '100%',
  ...($collapsed || $layout === 'horizontal' ? { justifyContent: 'center' } : {}),
}));

/**
 * Section title that truncates instead of pushing the hint icon out of view.
 *
 * `$collapsed` stops the title from filling the row so the title and the hint
 * icon can be centred together in the icon rail.
 */
export const LibrarySectionTitle = styled(PanelTitle, {
  shouldForwardProp: (prop) => prop !== '$collapsed',
})<{ $collapsed?: boolean }>(({ theme, $collapsed }) => ({
  flex: $collapsed ? '0 1 auto' : 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

/** Icon button that carries a section hint as its tooltip. */
export const LibraryHintButton = styled(IconButton)(({ theme }) => ({
  color: theme.palette.text.secondary,
  padding: theme.spacing(0.25),
  flexShrink: 0,
}));

/** Icon-only button used for icon-only library actions. */
export const LibraryIconButton = styled(IconButton)(({ theme }) => ({
  width: theme.typography.pxToRem(44),
  height: theme.typography.pxToRem(44),
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.spacing(1),
  color: theme.palette.text.secondary,
  fontSize: theme.typography.pxToRem(20),
  flexShrink: 0,
}));

/** Row that pairs the input path field of the inspector with its browse button. */
export const InspectorPathRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'flex-end',
  gap: theme.spacing(1),
  flexWrap: 'nowrap',
}));

/** Path text field that fills remaining space in the path row. */
export const InspectorPathField = styled(Box)({
  flex: '1 1 auto',
  minWidth: 0,
});

/** Browse button aligned with the input field in the path row. */
export const InspectorPathBrowseButton = styled(Button)({
  flexShrink: 0,
});

export const InspectorAddTrackButton = styled(Button)({
  minWidth: 0,
  whiteSpace: 'nowrap',
});

/** Wraps inspector fields in a 4-column layout. */
export const InspectorFieldsRow = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
  gap: theme.spacing(1.5),
  alignItems: 'start',
  [theme.breakpoints.down('lg')]: {
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  },
  [theme.breakpoints.down('sm')]: {
    gridTemplateColumns: 'minmax(0, 1fr)',
  },
}));

/** Grid item wrapper for inspector fields (keeps label + control together). */
export const InspectorField = styled(Box)(() => ({
  minWidth: 0,
  width: '100%',
}));

/** Grid item wrapper for wider fields (kept for compatibility; single column in 4-col grid). */
export const InspectorFieldWide = styled(Box)({
  minWidth: 0,
  width: '100%',
});

/** Grid item wrapper that spans every inspector column (filters, multi-line inputs). */
export const InspectorFieldFull = styled(Box)({
  minWidth: 0,
  width: '100%',
  gridColumn: '1 / -1',
});

/** Horizontal flex row used inside inspector fields. */
export const InspectorFlexRow = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

/** Vertical flex stack used inside inspector fields. */
export const InspectorFlexColumn = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
}));

/** Muted helper text under headings. */
export const PanelHint = styled(Typography)<{ component?: ElementType }>(({ theme }) => ({
  color: theme.palette.text.secondary,
  fontSize: theme.typography.pxToRem(12),
  fontWeight: 700,
}));

/** Header-style hint used in Workflow Details inspector. */
export const InspectorSectionHint = styled(PanelHint)(({ theme }) => ({
  color: theme.palette.text.primary,
  fontSize: theme.typography.pxToRem(16),
  fontWeight: 700,
  letterSpacing: theme.typography.pxToRem(0.2),
  marginBottom: theme.spacing(0.5),
}));

/**
 * A single draggable palette entry.
 *
 * `$collapsed` turns the row into an icon-only button: the grip and the label
 * are dropped, the kind glyph stays, and the label moves into a tooltip.
 * `$index` staggers the entrance animation so the entries appear one after
 * another instead of all at once.
 */
export const PaletteItem = styled(Button, {
  shouldForwardProp: (prop) => prop !== '$collapsed' && prop !== '$index' && prop !== '$layout',
})<{ $collapsed?: boolean; $index?: number; $layout?: 'vertical' | 'horizontal' }>(({ theme, $collapsed, $index, $layout }) => ({
  justifyContent: 'flex-start',
  gap: theme.spacing(1),
  textTransform: 'none',
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.spacing(1),
  padding: theme.spacing(1),
  cursor: 'grab',
  '&:active': { cursor: 'grabbing' },
  transition: `padding ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}, font-size ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}, background-color ${theme.transitions.duration.short}ms ${theme.transitions.easing.easeInOut}`,
  animation: `${$layout === 'horizontal' ? libraryItemEnterHorizontal : libraryItemEnterVertical} ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut} both`,
  animationDelay: `${libraryStaggerDelay($index ?? 0)}ms`,
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
  ...($collapsed
    ? {
        width: theme.typography.pxToRem(44),
        maxWidth: theme.typography.pxToRem(44),
        minWidth: theme.typography.pxToRem(44),
        aspectRatio: '1 / 1',
        padding: 0,
        justifyContent: 'center',
        fontSize: theme.typography.pxToRem(20),
        flexShrink: 0,
      }
    : {}),
}));

/**
 * Grip affordance inside a draggable library entry.
 *
 * The grip is the affordance that tells the user an entry can be dragged onto
 * the canvas, so it stays in every layout. Only the condensed rail drops it,
 * where the entry is a single icon and the label already moves into a
 * tooltip.
 */
export const LibraryDragHandle = styled('span', {
  shouldForwardProp: (prop) => prop !== '$collapsed',
})<{ $collapsed?: boolean }>(({ theme, $collapsed }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  color: theme.palette.text.secondary,
  maxWidth: $collapsed ? 0 : theme.typography.pxToRem(16),
  opacity: $collapsed ? 0 : 1,
  overflow: 'hidden',
  transition: `max-width ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}, opacity ${theme.transitions.duration.short}ms ${theme.transitions.easing.easeInOut}`,
}));

/** Node-kind glyph inside a library entry. */
export const LibraryItemIcon = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  color: theme.palette.text.secondary,
  flexShrink: 0,
}));

/**
 * Truncating label inside a draggable library entry.
 *
 * The label stays mounted while the rail is collapsed so it can fade out
 * instead of vanishing, and it is hidden from the accessibility tree once the
 * rail is narrow. The horizontal layout sizes the entry to its content, so
 * the label does not stretch to fill the row.
 */
export const LibraryItemLabel = styled('span', {
  shouldForwardProp: (prop) => prop !== '$collapsed' && prop !== '$layout',
})<{ $collapsed?: boolean; $layout?: 'vertical' | 'horizontal' }>(({ theme, $collapsed, $layout }) => ({
  flex: $layout === 'horizontal' ? '0 1 auto' : 1,
  minWidth: 0,
  textAlign: 'left',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  fontSize: theme.typography.body2.fontSize,
  lineHeight: theme.typography.body2.lineHeight,
  maxWidth: $collapsed ? 0 : theme.typography.pxToRem(160),
  opacity: $collapsed ? 0 : 1,
  transition: `max-width ${theme.transitions.duration.standard}ms ${theme.transitions.easing.easeInOut}, opacity ${theme.transitions.duration.short}ms ${theme.transitions.easing.easeInOut}`,
}));

/** Flex wrapper that lets a text field shrink inside a library row. */
export const LibraryField = styled(Box)(({ theme }) => ({
  flex: 1,
  minWidth: theme.spacing(8),
  display: 'flex',
}));

/**
 * Divider separating library sections.
 *
 * The rule is drawn flush with the card edges: it cancels the panel padding
 * with negative inline margins, and `align-self: stretch` keeps it spanning
 * the card in the collapsed rail too, where the panel centres its children
 * and a divider without an explicit width would collapse to nothing.
 */
export const LibraryDivider = styled(Divider, {
  shouldForwardProp: (prop) => prop !== '$collapsed',
})<{ $collapsed?: boolean }>(({ theme, $collapsed }) => ({
  margin: 0,
  marginInline: $collapsed ? theme.spacing(-1) : theme.spacing(-2),
  alignSelf: 'stretch',
  flexShrink: 0,
}));

/**
 * Body of the palette: the hint and the node entries.
 *
 * The vertical layout stacks the hint above the entries, while the
 * horizontal layout lays them out in a single wrapping row.
 */
export const LibraryBody = styled(Box, {
  shouldForwardProp: (prop) => prop !== '$layout',
})<{ $layout?: 'vertical' | 'horizontal' }>(({ theme, $layout }) => ({
  display: 'flex',
  flexDirection: $layout === 'horizontal' ? 'row' : 'column',
  alignItems: $layout === 'horizontal' ? 'center' : 'stretch',
  gap: theme.spacing(1),
  minWidth: 0,
  flex: $layout === 'horizontal' ? 1 : undefined,
}));

/**
 * Titled group of library rows inside the library card.
 *
 * `$collapsed` gives the group the full width of the rail and the same gap as
 * the panel padding, so an icon entry keeps the same inset on every side.
 * The horizontal layout turns the group into a wrapping row of entries and
 * spaces them like the toolbar spaces its buttons.
 */
export const LibrarySection = styled(Stack, {
  shouldForwardProp: (prop) => prop !== '$collapsed' && prop !== '$layout',
})<{ $collapsed?: boolean; $layout?: 'vertical' | 'horizontal' }>(({ theme, $collapsed, $layout }) => ({
  flexDirection: $layout === 'horizontal' ? 'row' : 'column',
  gap: $layout === 'horizontal' ? theme.spacing(1) : $collapsed ? theme.spacing(1) : theme.spacing(0.5),
  ...($layout === 'horizontal'
    ? { flexWrap: 'wrap', alignItems: 'center', flex: 1, minWidth: 0 }
    : $collapsed
      ? { width: '100%', alignItems: 'stretch' }
      : {}),
}));

/**
 * Card used by every custom React Flow node.
 *
 * The resting shadow is the shared soft shadow of the editor, the same one the
 * palette, the toolbar, and the inspector sit on, so a node belongs to the
 * same surface language as the panels around it.
 *
 * A node that reached a terminal state keeps the colour of that state on its
 * border - green once it succeeded, danger red once it failed - and lights up
 * from within: the inset glow spreads over a wide area and fades out gradually
 * instead of ending in a hard rim.
 */
export const NodeCard = styled(Paper, {
  shouldForwardProp: (prop) => prop !== '$selected' && prop !== '$status' && prop !== '$hasIssue',
})<WorkflowStatusProps>(({ theme, $selected, $status, $hasIssue }) => {
  // An errored node lights up from within in the danger colour, and so does a
  // selected node in the theme colour its selection border is drawn in.
  const isErrored = $hasIssue === true;
  const isSelected = $selected === true;
  const accent = isErrored ? theme.palette.error.main : isSelected ? theme.palette.primary.main : statusColor(theme, $status);
  const isSettled =
    $status === WORKFLOW_RUN_STATUS.SUCCEEDED || $status === WORKFLOW_RUN_STATUS.FAILED || $status === WORKFLOW_RUN_STATUS.CANCELLED;
  const isGlowing = isSettled || isErrored || isSelected || $status === WORKFLOW_RUN_STATUS.RUNNING;
  const shadows = [softShadow(theme)];
  if (isGlowing) {
    // The inner glow is built from three layers: a bright rim close to the
    // border, a band around it, and a wide haze that reaches far into the
    // card. The alphas are low enough for the layers to blend into one soft
    // falloff instead of three visible rings.
    shadows.push(`inset 0 0 ${theme.typography.pxToRem(10)} ${alpha(accent, 0.14)}`);
    shadows.push(`inset 0 0 ${theme.typography.pxToRem(26)} ${alpha(accent, 0.1)}`);
    shadows.push(`inset 0 0 ${theme.typography.pxToRem(48)} ${alpha(accent, 0.06)}`);
  }
  return {
    minWidth: theme.spacing(20),
    maxWidth: theme.spacing(36),
    padding: theme.spacing(1.25),
    border: `${theme.typography.pxToRem(2)} solid ${isSettled || isErrored || $selected ? accent : alpha(accent, 0.6)}`,
    borderRadius: theme.spacing(1),
    backgroundColor: theme.palette.background.paper,
    boxShadow: shadows.join(', '),
  };
});

/**
 * Heading row of a canvas node: kind glyph, kind title, and status indicator.
 *
 * The bottom rule is drawn flush with the card edges: the row cancels the card
 * padding with negative inline margins and restores it as its own padding, so
 * the rule spans the whole card while the title and the status indicator stay
 * aligned with the content underneath them.
 */
export const NodeHeader = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(0.75),
  marginInline: theme.spacing(-1.25),
  paddingInline: theme.spacing(1.25),
  paddingBottom: theme.spacing(0.75),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
}));

/** Kind glyph inside a node header. */
export const NodeKindIcon = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  color: theme.palette.text.secondary,
  flexShrink: 0,
}));

/** Node kind name shown as the title of a node. */
export const NodeKindTitle = styled(Typography)(({ theme }) => ({
  flex: 1,
  minWidth: 0,
  fontWeight: theme.typography.fontWeightMedium,
  fontSize: theme.typography.subtitle2.fontSize,
  lineHeight: theme.typography.subtitle2.lineHeight,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

/** Slot that holds the circular status indicator of a node. */
export const NodeStatusSlot = styled('span', {
  shouldForwardProp: (prop) => prop !== '$status',
})<WorkflowStatusProps>(({ theme, $status }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  color: statusColor(theme, $status),
  flexShrink: 0,
}));

/**
 * Golden run spinner of a node: the progress ring plus the glow around it.
 *
 * The spinner marks a node that is queued or doing work, so it keeps one
 * fixed colour instead of borrowing the run status colour. The glow is spread
 * over two layers so it reads as a soft halo rather than a hard rim.
 */
export const NodeSpinner = styled('span')(({ theme }) => ({
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '50%',
  color: WORKFLOW_COLORS.spinner,
  boxShadow: `0 0 ${theme.typography.pxToRem(6)} ${alpha(WORKFLOW_COLORS.spinner, 0.7)}, 0 0 ${theme.typography.pxToRem(14)} ${alpha(WORKFLOW_COLORS.spinner, 0.35)}`,
}));

/** Glowing spot in the centre of the node spinner. */
export const NodeSpinnerSpot = styled('span')(({ theme }) => ({
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: theme.typography.pxToRem(4),
  height: theme.typography.pxToRem(4),
  borderRadius: '50%',
  backgroundColor: WORKFLOW_COLORS.spinner,
  boxShadow: `0 0 ${theme.typography.pxToRem(4)} ${WORKFLOW_COLORS.spinner}`,
}));

/**
 * Round badge that shows a finished run status.
 *
 * A succeeded node is filled with the success colour and carries a contrast
 * coloured tick, so a completed node reads as a solid mark. The other
 * outcomes keep an outlined ring in their own colour.
 */
export const NodeStatusBadge = styled('span', {
  shouldForwardProp: (prop) => prop !== '$status',
})<WorkflowStatusProps>(({ theme, $status }) => {
  const color = statusColor(theme, $status);
  const filled = $status === WORKFLOW_RUN_STATUS.SUCCEEDED;
  return {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: theme.typography.pxToRem(18),
    height: theme.typography.pxToRem(18),
    borderRadius: '50%',
    color: filled ? theme.palette.success.contrastText : color,
    backgroundColor: filled ? color : 'transparent',
    border: `${theme.typography.pxToRem(1)} solid ${color}`,
    fontSize: theme.typography.pxToRem(10),
  };
});

/** Body of a canvas node, below the header rule. */
export const NodeBody = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(0.5),
  paddingTop: theme.spacing(0.75),
}));

/** Preview area for a canvas node (thumbnail / audio icon). */
export const NodePreviewWrap = styled('div')(({ theme }) => ({
  width: theme.spacing(6),
  height: theme.spacing(6),
  flexShrink: 0,
  borderRadius: theme.spacing(0.75),
  overflow: 'hidden',
  backgroundColor: theme.palette.action.hover,
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
}));

/** Row wrapping a small preview and node detail text. */
export const NodePreviewRow = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: theme.spacing(1),
}));

/** Detail text stack next to a node preview. */
export const NodePreviewDetails = styled(Stack)(({ theme }) => ({
  minWidth: 0,
  flex: 1,
  gap: theme.spacing(0.5),
}));

/** Image thumbnail in a canvas node preview. */
export const NodePreviewImage = styled('img')({
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  display: 'block',
});

/** Audio placeholder in a canvas node preview. */
export const NodePreviewAudio = styled('div')(({ theme }) => ({
  width: '100%',
  height: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: theme.palette.text.secondary,
  fontSize: theme.typography.pxToRem(24),
}));

/** User-facing label of a canvas node. */
export const NodeLabel = styled(Typography)(({ theme }) => ({
  fontSize: theme.typography.body2.fontSize,
  fontWeight: theme.typography.fontWeightMedium,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
}));

/** Column of configured property chips on a canvas node. */
export const NodeDetailList = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(0.5),
  alignItems: 'flex-start',
  minWidth: 0,
}));

/** Single configured property shown on a canvas node. */
export const NodePropertyChip = styled('span')(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing(0.5),
  maxWidth: '100%',
  padding: theme.spacing(0.25, 0.75),
  borderRadius: theme.spacing(0.75),
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  backgroundColor: alpha(theme.palette.text.primary, 0.04),
  color: theme.palette.text.secondary,
  fontSize: theme.typography.pxToRem(11),
  lineHeight: 1.4,
}));

/** Icon inside a node property chip. */
export const NodePropertyIcon = styled('span')({
  display: 'inline-flex',
  alignItems: 'center',
  flexShrink: 0,
});

/** Truncating label inside a node property chip. */
export const NodePropertyLabel = styled('span')({
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  minWidth: 0,
});

/** Progress bar of a node that is doing work. */
export const NodeProgress = styled(LinearProgress)(({ theme }) => ({
  height: theme.typography.pxToRem(4),
  borderRadius: theme.spacing(0.5),
  flex: 1,
  minWidth: 0,
}));

/** Row that pairs the progress bar with its percentage. */
export const NodeProgressRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(0.75),
  marginTop: theme.spacing(0.25),
}));

/** Percentage rendered next to the progress bar of a node. */
export const NodeProgressValue = styled(Typography)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(11),
  color: theme.palette.text.secondary,
  flexShrink: 0,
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

/** Card list inside the library drawer body. */
export const LibraryList = styled(List)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  padding: theme.spacing(2),
}));

/** One saved workflow card in the library drawer. */
export const LibraryRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(0.5),
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.background.paper,
  boxShadow: softShadow(theme),
  '& .MuiListItemButton-root': {
    minWidth: 0,
    padding: theme.spacing(1),
    borderRadius: theme.shape.borderRadius,
  },
  '& .MuiListItemText-primary': {
    minWidth: 0,
  },
}));

export const LibraryActions = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'center',
  flexShrink: 0,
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

/** Vertical grouping inside the run console. */
export const ConsoleSection = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(0.75),
}));

/** Horizontal run-action row with evenly aligned controls. */
export const RunControlRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  gap: theme.spacing(1),
  '& .MuiButton-root': {
    height: theme.spacing(5),
    flexShrink: 0,
  },
  '& .MuiInputBase-root': {
    height: theme.spacing(5),
  },
}));

/** Run history field with its caption above the select. */
export const RunHistoryField = styled(Stack)(({ theme }) => ({
  minWidth: theme.spacing(30),
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: theme.spacing(0.5),
  '& label': {
    marginBottom: 0,
    whiteSpace: 'nowrap',
  },
  '& .MuiFormControl-root': {
    width: '100%',
  },
}));

/** Runtime override field with its caption above the input. */
export const RunRuntimeField = styled(Stack)(({ theme }) => ({
  flexGrow: 0,
  flexShrink: 1,
  flexBasis: theme.spacing(36),
  minWidth: theme.spacing(28),
  maxWidth: theme.spacing(48),
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: theme.spacing(0.5),
  '& label': {
    marginBottom: 0,
    whiteSpace: 'nowrap',
  },
}));

/** Runtime override input sized to share the run-action row. */
export const RunRuntimeInput = styled(TextField)(() => ({
  flexGrow: 1,
  minWidth: 0,
  '& .MuiInputBase-root': {
    width: '100%',
  },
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

/** One status pair in a run timeline. */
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

/** Scroll container for the run event log. */
export const EventList = styled(Box)(({ theme }) => ({
  height: theme.spacing(30),
  overflowY: 'auto',
  overflowX: 'hidden',
  paddingRight: theme.spacing(0.5),
}));

/** One timestamped entry in the run event log. */
export const EventRow = styled(Stack)(({ theme }) => ({
  flexDirection: 'row',
  alignItems: 'flex-start',
  gap: theme.spacing(1),
  paddingBlock: theme.spacing(0.5),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  minHeight: theme.spacing(4),
}));

/** Sizing box that gives the virtualized event list its scrollable height. */
export const EventCanvas = styled(Box, {
  shouldForwardProp: (prop) => prop !== '$height',
})<{ $height: number }>(({ $height }) => ({
  position: 'relative',
  width: '100%',
  height: $height,
}));

/** Absolutely positioned slot that holds one virtualized event row. */
export const EventSlot = styled(Box, {
  shouldForwardProp: (prop) => prop !== '$offset',
})<{ $offset: number }>(({ $offset }) => ({
  position: 'absolute',
  top: 0,
  left: 0,
  width: '100%',
  transform: `translateY(${$offset}px)`,
}));

/** Monospaced timestamp column in the event log. */
export const EventTime = styled(Typography)(({ theme }) => ({
  fontFamily: 'monospace',
  fontSize: theme.typography.pxToRem(11),
  color: theme.palette.text.secondary,
  whiteSpace: 'nowrap',
}));
