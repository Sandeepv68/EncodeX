import { styled } from '@mui/material/styles';
import { Box, Typography } from '@mui/material';
import { keyframes } from '@emotion/react';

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

/** Row that lays the backend buttons out. @const BackendsRow */
export const BackendsRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(1.5),
}));

/**
 * Button-like tile representing one transcoder backend.
 * @const BackendButton
 */
export const BackendButton = styled('button', {
  shouldForwardProp: (prop) => prop !== '$selected',
})<{ $selected: boolean }>(({ theme, $selected }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  padding: theme.spacing(1, 1.5),
  minWidth: theme.typography.pxToRem(170),
  cursor: 'pointer',
  textAlign: 'left',
  font: 'inherit',
  color: theme.palette.text.primary,
  backgroundColor: theme.palette.background.paper,
  border: `${theme.typography.pxToRem(1)} solid ${$selected ? theme.palette.primary.main : theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  transition: theme.transitions.create(['border-color', 'background-color'], {
    duration: theme.transitions.duration.short,
  }),
  '&:hover': {
    borderColor: theme.palette.primary.main,
  },
  '&:focus-visible': {
    outline: `${theme.typography.pxToRem(2)} solid ${theme.palette.primary.main}`,
    outlineOffset: theme.typography.pxToRem(2),
  },
}));

/** Square slot holding the backend mark. @const BackendLogoBox */
export const BackendLogoBox = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: theme.typography.pxToRem(26),
  height: theme.typography.pxToRem(26),
  flexShrink: 0,
  color: theme.palette.text.primary,
}));

/** Name of the backend shown next to its mark. @const BackendName */
export const BackendName = styled(Typography)({
  fontWeight: 600,
  flexGrow: 1,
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

/** One executable entry (command, source and path). @const BackendBinaryRow */
export const BackendBinaryRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.25),
}));

/** Name of an executable. @const BackendBinaryName */
export const BackendBinaryName = styled(Typography)(({ theme }) => ({
  fontFamily: 'monospace',
  fontSize: theme.typography.pxToRem(13),
  fontWeight: 600,
}));

/** Absolute path (or the source description) of an executable. @const BackendBinaryPath */
export const BackendBinaryPath = styled(Typography)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(12),
  color: theme.palette.text.secondary,
  wordBreak: 'break-all',
}));

/** Pill naming where an executable was found. @const BackendSourceBadge */
export const BackendSourceBadge = styled('span', {
  shouldForwardProp: (prop) => prop !== '$available',
})<{ $available: boolean }>(({ theme, $available }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  padding: theme.spacing(0.25, 0.75),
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
