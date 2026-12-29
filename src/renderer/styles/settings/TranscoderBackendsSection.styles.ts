import { styled } from '@mui/material/styles';
import { Box, Typography } from '@mui/material';
import { keyframes } from '@emotion/react';
import { ProviderButton, ProviderGrid, ProviderName, ProviderSeparator } from './AiProviderSettingsSection.styles';

/**
 * Slow pulse used by the availability beacon of a ready backend, so the
 * status is readable at a glance without a legend.
 */
const beaconPulse = keyframes`
  0% { box-shadow: 0 0 0 0 currentColor; opacity: 1; }
  70% { box-shadow: 0 0 0 0.4em transparent; opacity: 0.85; }
  100% { box-shadow: 0 0 0 0 transparent; opacity: 1; }
`;

/** Header row holding the section title and the re-check action. @const BackendsHeader */
export const BackendsHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(1),
}));

/**
 * Row that lays the backend tiles out. It reuses the AI-provider grid so the
 * backend tiles sit in the same rhythm as the provider buttons, but the row is
 * capped at half the section width so the tiles stay half as wide as the
 * provider buttons.
 * @const BackendsRow
 */
export const BackendsRow = styled(ProviderGrid)(({ theme }) => ({
  width: '100%',
  maxWidth: '50%',
  minWidth: 0,
  gridTemplateColumns: `repeat(auto-fit, minmax(${theme.spacing(20)}, 1fr))`,
}));

/**
 * Tile representing one transcoder backend. It reuses the AI-provider button
 * so both sections show the same control, while allowing the tile to shrink
 * below its content's intrinsic width so the beacon stays inside it.
 * @const BackendButton
 */
export const BackendButton = styled(ProviderButton)(({ theme }) => ({
  minWidth: 0,
  gap: theme.spacing(1),
  padding: theme.spacing(1, 1.5),
}));

/** Vertical rule separating the mark from the name. @const BackendSeparator */
export const BackendSeparator = styled(ProviderSeparator)({});

/** Square slot holding the backend mark. @const BackendLogoBox */
export const BackendLogoBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: theme.spacing(4),
  height: theme.spacing(4),
  flexShrink: 0,
  color: 'inherit',
}));

/** Name of the backend shown next to its mark. @const BackendName */
export const BackendName = styled(ProviderName)({
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

/**
 * Round beacon that lights up when the backend is available.
 * @const StatusBeacon
 */
export const StatusBeacon = styled('span', {
  shouldForwardProp: (prop) => prop !== '$state',
})<{ $state: 'available' | 'unavailable' | 'checking' }>(({ theme, $state }) => ({
  width: theme.typography.pxToRem(10),
  height: theme.typography.pxToRem(10),
  borderRadius: '50%',
  flexShrink: 0,
  color:
    $state === 'available'
      ? theme.palette.success.main
      : $state === 'unavailable'
        ? theme.palette.error.main
        : theme.palette.text.secondary,
  backgroundColor: 'currentColor',
  animation: $state === 'available' ? `${beaconPulse} 2.4s ease-out infinite` : 'none',
}));

/** Card that explains the selected backend. @const BackendDetailCard */
export const BackendDetailCard = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1.5),
  padding: theme.spacing(2),
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.background.default,
}));

/** Header of the detail card: mark, name and status badge. @const BackendDetailHeader */
export const BackendDetailHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

/** Title of the detail card. @const BackendDetailTitle */
export const BackendDetailTitle = styled(Typography)({
  fontWeight: 600,
  flexGrow: 1,
});

/** Explanatory paragraph inside the detail card. @const BackendDetailDescription */
export const BackendDetailDescription = styled(Typography)(({ theme }) => ({
  color: theme.palette.text.secondary,
}));

/** Heading of a block inside the detail card. @const BackendDetailLabel */
export const BackendDetailLabel = styled(Typography)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(11),
  fontWeight: 700,
  letterSpacing: theme.typography.pxToRem(0.5),
  textTransform: 'uppercase',
  color: theme.palette.text.secondary,
}));

/** List of executables found for the selected backend. @const BackendBinaryList */
export const BackendBinaryList = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.75),
}));

/**
 * One executable entry. The command, its source badge and the resolved path
 * share a single line, so the location details read as one compact row
 * instead of three stacked lines.
 * @const BackendBinaryRow
 */
export const BackendBinaryRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'row',
  alignItems: 'center',
  gap: theme.spacing(1),
  minWidth: 0,
}));

/** Name of an executable. @const BackendBinaryName */
export const BackendBinaryName = styled(Typography)(({ theme }) => ({
  fontFamily: 'monospace',
  fontSize: theme.typography.pxToRem(13),
  fontWeight: 600,
  flexShrink: 0,
}));

/** Absolute path (or the source description) of an executable. @const BackendBinaryPath */
export const BackendBinaryPath = styled(Typography)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(12),
  color: theme.palette.text.secondary,
  flexGrow: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  direction: 'ltr',
  textAlign: 'left',
}));

/** List of the executables that could not be found. @const BackendMissingList */
export const BackendMissingList = styled(Typography)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(12),
  color: theme.palette.error.main,
  wordBreak: 'break-all',
}));

/** Pill naming where an executable was found. @const BackendSourceBadge */
export const BackendSourceBadge = styled('span', {
  shouldForwardProp: (prop) => prop !== '$available',
})<{ $available: boolean }>(({ theme, $available }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  alignSelf: 'center',
  textAlign: 'center',
  lineHeight: 1,
  flexShrink: 0,
  padding: theme.spacing(0.5, 0.75),
  borderRadius: theme.shape.borderRadius,
  fontSize: theme.typography.pxToRem(11),
  fontWeight: 600,
  whiteSpace: 'nowrap',
  color: $available ? theme.palette.success.main : theme.palette.error.main,
  backgroundColor: 'transparent',
  border: `${theme.typography.pxToRem(1)} solid currentColor`,
  '&:hover': {
    backgroundColor: 'transparent',
  },
}));
