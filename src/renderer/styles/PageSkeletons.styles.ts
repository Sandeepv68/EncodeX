import { styled } from '@mui/material/styles';
import { Box, Skeleton } from '@mui/material';

export const LoadingRegion = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  height: '100%',
  minHeight: 0,
});

export const SkeletonPageHeaderRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  marginBottom: theme.spacing(2),
}));

export const SkeletonPageIcon = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(24),
  height: theme.typography.pxToRem(24),
  borderRadius: theme.typography.pxToRem(6),
}));

export const SkeletonPageTitle = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(180),
  height: theme.typography.pxToRem(28),
  borderRadius: theme.typography.pxToRem(6),
}));

export const SkeletonStack = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2),
  minWidth: 0,
}));

export const SkeletonRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(2),
  minWidth: 0,
  [theme.breakpoints.up('sm')]: { flexDirection: 'row' },
}));

export const SkeletonFieldGrid = styled(Box)(({ theme }) => ({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fit, minmax(${theme.typography.pxToRem(160)}, 1fr))`,
  gap: theme.spacing(2),
}));

export const SkeletonField = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.75),
  flex: 1,
  minWidth: 0,
}));

export const SkeletonToggleRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

export const SkeletonPushEnd = styled(Box)({
  marginInlineStart: 'auto',
});

export const SkeletonFilePathRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  minWidth: 0,
}));

export const SkeletonDivider = styled(Box)(({ theme }) => ({
  width: '100%',
  height: theme.typography.pxToRem(1),
  backgroundColor: theme.palette.divider,
}));

export const SkeletonTable = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
  padding: theme.spacing(1),
  overflow: 'hidden',
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
}));

export const SkeletonTableRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  '& > *': { flex: 1 },
}));

export const SkeletonMetaRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
}));

export const SkeletonChipRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

export const SkeletonLogRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  paddingBlock: theme.spacing(0.25),
}));

export const SkeletonPlayer = styled(Skeleton)(({ theme }) => ({
  width: '100%',
  aspectRatio: '16 / 9',
  borderRadius: theme.shape.borderRadius,
}));

export const SkeletonTimeline = styled(Skeleton)(({ theme }) => ({
  width: '100%',
  height: theme.typography.pxToRem(64),
  borderRadius: theme.shape.borderRadius,
}));

export const SkeletonDropZone = styled(Skeleton)(({ theme }) => ({
  width: '100%',
  height: theme.typography.pxToRem(150),
  borderRadius: theme.typography.pxToRem(12),
}));

export const SkeletonInput = styled(Skeleton)(({ theme }) => ({
  width: '100%',
  height: theme.typography.pxToRem(40),
  borderRadius: theme.typography.pxToRem(8),
  flex: 1,
}));

export const SkeletonButton = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(148),
  height: theme.typography.pxToRem(40),
  borderRadius: theme.typography.pxToRem(8),
  flexShrink: 0,
}));

export const SkeletonProgress = styled(Skeleton)(({ theme }) => ({
  width: '100%',
  height: theme.typography.pxToRem(8),
  borderRadius: theme.typography.pxToRem(4),
}));

export const SkeletonIconButton = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(36),
  height: theme.typography.pxToRem(36),
  borderRadius: theme.typography.pxToRem(8),
}));

export const SkeletonIconButtonSmall = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(24),
  height: theme.typography.pxToRem(24),
  borderRadius: theme.typography.pxToRem(6),
}));

export const SkeletonSwitch = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(42),
  height: theme.typography.pxToRem(24),
  borderRadius: theme.typography.pxToRem(12),
  flexShrink: 0,
}));

export const SkeletonThemeCard = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(148),
  height: theme.typography.pxToRem(116),
  borderRadius: theme.shape.borderRadius,
}));

export const SkeletonSettingsLabelBlock = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.75),
  flex: 1,
  minWidth: 0,
}));

export const SkeletonSearchField = styled(Skeleton)(({ theme }) => ({
  flex: 1,
  minWidth: theme.typography.pxToRem(160),
  maxWidth: theme.typography.pxToRem(420),
  height: theme.typography.pxToRem(28),
  borderRadius: theme.typography.pxToRem(6),
}));

export const SkeletonHistorySearchField = styled(Skeleton)(({ theme }) => ({
  flex: '1 1 auto',
  minWidth: theme.typography.pxToRem(180),
  maxWidth: theme.typography.pxToRem(360),
  height: theme.typography.pxToRem(34),
  borderRadius: theme.typography.pxToRem(6),
}));

export const SkeletonHistorySelect = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(120),
  height: theme.typography.pxToRem(34),
  borderRadius: theme.typography.pxToRem(6),
  flexShrink: 0,
}));

export const SkeletonHistoryButton = styled(Skeleton)(({ theme }) => ({
  minWidth: theme.typography.pxToRem(72),
  height: theme.typography.pxToRem(34),
  borderRadius: theme.typography.pxToRem(6),
  flexShrink: 0,
}));

export const SkeletonHistoryRowInner = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1.5),
  flex: 1,
  minWidth: 0,
  padding: theme.spacing(1),
}));

export const SkeletonHistoryRemove = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(30),
  height: theme.typography.pxToRem(30),
  borderRadius: '50%',
  flexShrink: 0,
  marginInlineEnd: theme.spacing(1),
}));

export const SkeletonCopilotLayout = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minHeight: 0,
});

export const SkeletonChatArea = styled(Box)(({ theme }) => ({
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing(1.5),
  padding: theme.spacing(3),
}));

export const SkeletonComposer = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
  paddingInline: theme.spacing(2),
  paddingBottom: theme.spacing(2),
}));

export const SkeletonComposerShell = styled(Skeleton)(({ theme }) => ({
  width: '100%',
  height: theme.typography.pxToRem(56),
  borderRadius: theme.typography.pxToRem(24),
}));

export const SkeletonLogo = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(160),
  height: theme.typography.pxToRem(112),
  marginInline: 'auto',
  borderRadius: theme.shape.borderRadius,
}));

export const SkeletonThumb = styled(Skeleton)({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  borderRadius: 0,
});

/** Toolbar button placeholder matching the Workflows icon-button row. */
export const SkeletonToolbarButton = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(30),
  height: theme.typography.pxToRem(30),
  borderRadius: theme.spacing(0.75),
  flexShrink: 0,
}));

/** Vertical list used for the Workflows palette entries. */
export const SkeletonPaletteList = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.5),
}));

/** One bordered palette entry placeholder. */
export const SkeletonPaletteItem = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  height: theme.typography.pxToRem(40),
  paddingInline: theme.spacing(1),
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.spacing(1),
}));

/** One palette row placeholder: icon and field. */
export const SkeletonPaletteFieldRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

/** Canvas surface placeholder that hosts the pipeline bones. */
export const SkeletonCanvasArea = styled(Box)(({ theme }) => ({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 1,
  minHeight: theme.spacing(40),
  padding: theme.spacing(3),
  overflow: 'hidden',
}));

/** Horizontal pipeline of node and edge placeholders inside the canvas. */
export const SkeletonCanvasFlow = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  flexWrap: 'wrap',
  gap: theme.spacing(1),
}));

/** One pipeline node placeholder. */
export const SkeletonCanvasNode = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(152),
  height: theme.typography.pxToRem(56),
  borderRadius: theme.spacing(1),
}));

/** Connector placeholder between two pipeline nodes. */
export const SkeletonCanvasEdge = styled(Skeleton)(({ theme }) => ({
  width: theme.typography.pxToRem(36),
  height: theme.typography.pxToRem(3),
  borderRadius: theme.typography.pxToRem(2),
}));

/** Zoom-control stack pinned to the canvas corner. */
export const SkeletonCanvasControls = styled(Box)(({ theme }) => ({
  position: 'absolute',
  top: theme.spacing(1.5),
  left: theme.spacing(1.5),
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.5),
}));

/** Minimap placeholder pinned to the opposite canvas corner. */
export const SkeletonCanvasMinimap = styled(Skeleton)(({ theme }) => ({
  position: 'absolute',
  right: theme.spacing(1.5),
  bottom: theme.spacing(1.5),
  width: theme.typography.pxToRem(120),
  height: theme.typography.pxToRem(80),
  borderRadius: theme.spacing(0.5),
}));

/** Tab strip placeholder for the merged inspector and console card. */
export const SkeletonTabRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(3),
  paddingBottom: theme.spacing(1),
  borderBottom: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
}));
