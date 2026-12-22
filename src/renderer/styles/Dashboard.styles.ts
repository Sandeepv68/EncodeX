import { alpha, styled, keyframes } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';
import { Box, Card, CardActionArea, CardContent, Grid, Typography } from '@mui/material';
import type { ElementType } from 'react';
import { SHADOWS, OVERLAY_COLORS } from '../../shared/theme/colors';

const fadeSlideUp = (theme: Theme) => keyframes`
  from { opacity: 0; transform: translateY(${theme.typography.pxToRem(12)}); }
  to { opacity: 1; transform: translateY(0); }
`;

const fadeInScale = keyframes`
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
`;

export const WelcomeTitle = styled(Typography)<{ component?: ElementType }>(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  color: theme.palette.primary.main,
  fontWeight: 700,
  marginBottom: theme.spacing(1),
  textShadow:
    theme.palette.mode === 'dark'
      ? `0 ${theme.typography.pxToRem(2)} ${theme.typography.pxToRem(12)} ${alpha(theme.palette.common.black, 0.6)}`
      : `0 ${theme.typography.pxToRem(2)} ${theme.typography.pxToRem(8)} ${alpha(theme.palette.common.black, 0.2)}`,
  animation: `${fadeSlideUp(theme)} 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards`,
  animationDelay: '0.05s',
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
}));

/**
 * The greeting line of the welcome heading.
 *
 * The text cross-fades between locales, so it fades out before the next
 * translation is swapped in and fades back in afterwards.
 */
export const WelcomeGreetingText = styled('span', {
  shouldForwardProp: (prop) => prop !== '$visible',
})<{ $visible: boolean }>(({ theme, $visible }) => ({
  opacity: $visible ? 1 : 0,
  transform: $visible ? 'translateY(0)' : `translateY(${theme.typography.pxToRem(8)})`,
  transition: `opacity ${theme.typography.pxToRem(450)} cubic-bezier(0.4, 0, 0.2, 1), transform ${theme.typography.pxToRem(450)} cubic-bezier(0.4, 0, 0.2, 1)`,
  willChange: 'opacity, transform',
  '@media (prefers-reduced-motion: reduce)': {
    transition: 'none',
    transform: 'none',
  },
}));

export const WelcomeIcon = styled('img')(({ theme }) => ({
  width: theme.typography.pxToRem(200),
  height: theme.typography.pxToRem(200),
  marginBottom: theme.spacing(1),
  borderRadius: theme.typography.pxToRem(10),
  boxShadow: theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_DARK : SHADOWS(theme).SOFT_LIGHT,
  userSelect: 'none',
  WebkitUserSelect: 'none',
  pointerEvents: 'none',
  filter: `drop-shadow(0 ${theme.typography.pxToRem(1)} ${theme.typography.pxToRem(2)} ${OVERLAY_COLORS.black25})`,
  animation: `${fadeInScale} 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards`,
  animationDelay: '0.1s',
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
}));

export const DashboardSubtitle = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(3),
  textAlign: 'center',
  maxWidth: theme.typography.pxToRem(560),
  textShadow:
    theme.palette.mode === 'dark'
      ? `0 ${theme.typography.pxToRem(2)} ${theme.typography.pxToRem(10)} ${alpha(theme.palette.common.black, 0.5)}`
      : `0 ${theme.typography.pxToRem(1)} ${theme.typography.pxToRem(6)} ${alpha(theme.palette.common.black, 0.18)}`,
  animation: `${fadeSlideUp(theme)} 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards`,
  animationDelay: '0.18s',
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
}));

export const FeatureCard = styled(Card, {
  shouldForwardProp: (prop) => prop !== 'gradientAngle' && prop !== '$animationDelay' && prop !== '$static' && prop !== '$dragOverlay',
})<{ gradientAngle?: number; $animationDelay?: string; $static?: boolean; $dragOverlay?: boolean }>(
  ({ theme, gradientAngle = 180, $animationDelay, $static, $dragOverlay }) => ({
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: theme.palette.background.paper,
    backgroundImage: `linear-gradient(${gradientAngle}deg, ${theme.palette.primary.main}${theme.palette.mode === 'dark' ? '0F' : '1A'} 0%, ${theme.palette.background.paper} 55%)`,
    border: `${theme.typography.pxToRem(1)} solid`,
    borderColor: theme.palette.divider,
    boxShadow: $dragOverlay ? theme.shadows[8] : theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_DARK : SHADOWS(theme).SOFT_LIGHT,
    transition: 'box-shadow 0.2s, border-color 0.2s, transform 0.2s, background-image 0.2s',
    animation: $static ? 'none' : `${fadeSlideUp(theme)} 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards`,
    animationDelay: $static ? undefined : $animationDelay,
    '@media (prefers-reduced-motion: reduce)': {
      animation: 'none',
    },
    '&:hover': {
      borderColor: theme.palette.primary.main,
      transform: `translateY(${theme.typography.pxToRem(-2)})`,
      backgroundImage: `linear-gradient(${gradientAngle}deg, ${theme.palette.primary.main}${theme.palette.mode === 'dark' ? '1A' : '26'} 0%, ${theme.palette.background.paper} 65%)`,
      boxShadow: theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_HOVER_DARK : SHADOWS(theme).SOFT_HOVER_LIGHT,
    },
  }),
);

export const CardLink = styled(CardActionArea)(({ theme }) => ({
  padding: theme.spacing(2),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  flexGrow: 1,
  position: 'relative',
  zIndex: 1,
}));

/** Decorative concentric-circle rings layered behind the card content. @const CardBackgroundSvg */
export const CardBackgroundSvg = styled('svg')(({ theme }) => ({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  zIndex: 0,
  color: theme.palette.mode === 'dark' ? OVERLAY_COLORS.white03 : OVERLAY_COLORS.black04,
  pointerEvents: 'none',
}));

export const FeatureIconBox = styled(Box)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(40),
  color: theme.palette.primary.main,
  marginBottom: theme.spacing(1),
  display: 'flex',
  justifyContent: 'flex-start',
  '& svg': {
    filter:
      theme.palette.mode === 'dark'
        ? `drop-shadow(0 ${theme.typography.pxToRem(2)} ${theme.typography.pxToRem(4)} ${alpha(theme.palette.common.black, 0.55)})`
        : `drop-shadow(0 ${theme.typography.pxToRem(1)} ${theme.typography.pxToRem(3)} ${alpha(theme.palette.common.black, 0.25)})`,
  },
}));

export const CardTitleText = styled(Typography)<{ component?: ElementType }>(({ theme }) => ({
  marginBottom: theme.spacing(0.5),
  textAlign: 'start',
}));

export const CardBody = styled(CardContent)({
  padding: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  flexGrow: 1,
});

/** Full-viewport centered column holding the dashboard content. @const DashboardRoot */
export const DashboardRoot = styled(Box)({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  minHeight: '100%',
  width: '100%',
});

/** Feature-card grid centered across the full width. @const FeatureGrid */
export const FeatureGrid = styled(Grid)({
  justifyContent: 'center',
  width: '100%',
});

/** Single feature-card grid cell stretched so cards equalize. @const FeatureGridItem */
export const FeatureGridItem = styled(Grid)({
  display: 'flex',
});

/** Card description pinned to the bottom of the card body. @const CardDescription */
export const CardDescription = styled(Typography)({
  marginTop: 'auto',
});

/** Footer hint row listing the shortcuts-help chord. @const DashboardFooter */
export const DashboardFooter = styled(Typography)(({ theme }) => ({
  marginTop: theme.spacing(3),
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  padding: `${theme.spacing(0.75)} ${theme.spacing(1.5)}`,
  borderRadius: theme.shape.borderRadius,
  backgroundColor: theme.palette.background.paper,
  boxShadow: theme.palette.mode === 'dark' ? SHADOWS(theme).SOFT_DARK : SHADOWS(theme).SOFT_LIGHT,
  animation: `${fadeSlideUp(theme)} 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards`,
  animationDelay: '0.9s',
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
}));
