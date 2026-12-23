import { styled } from '@mui/material/styles';
import { Box, Paper, Typography } from '@mui/material';

export const ShortcutsDialogPaper = styled(Paper)(({ theme }) => ({
  width: theme.typography.pxToRem(1320),
  maxWidth: '96vw',
}));

export const ShortcutsContent = styled(Box)(({ theme }) => ({
  maxHeight: `min(72vh, ${theme.typography.pxToRem(768)})`,
  overflowY: 'auto',
  padding: theme.spacing(0, 3, 3, 3),
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: theme.spacing(0.5, 4),
  alignContent: 'start',
  [theme.breakpoints.down('lg')]: {
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  },
  [theme.breakpoints.down('sm')]: {
    gridTemplateColumns: '1fr',
  },
}));

export const ShortcutsSection = styled('section')(({ theme }) => ({
  minWidth: 0,
  paddingTop: theme.spacing(2.5),
}));

export const ShortcutsSectionHeader = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  marginBottom: theme.spacing(0.75),
  color: theme.palette.text.secondary,
}));

export const ShortcutsSectionIcon = styled(Box)(({ theme }) => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: theme.typography.pxToRem(18),
  fontSize: theme.typography.pxToRem(13),
  color: theme.palette.primary.main,
  flexShrink: 0,
}));

export const ShortcutsSectionTitle = styled(Typography)(({ theme }) => ({
  fontWeight: 700,
  textTransform: 'uppercase',
  fontSize: theme.typography.pxToRem(11),
  letterSpacing: theme.typography.pxToRem(0.8),
  color: theme.palette.text.secondary,
  lineHeight: 1.4,
}));

export const ShortcutRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: theme.spacing(2),
  padding: theme.spacing(0.75, 0),
}));

export const ShortcutLabel = styled(Typography)(({ theme }) => ({
  fontSize: theme.typography.pxToRem(13.5),
}));

export const ShortcutKey = styled(Box)(({ theme }) => ({
  fontFamily: "ui-monospace, 'Cascadia Mono', 'Consolas', monospace",
  fontSize: theme.typography.pxToRem(12),
  color: theme.palette.text.primary,
  backgroundColor: theme.palette.action.hover,
  border: `${theme.typography.pxToRem(1)} solid ${theme.palette.divider}`,
  borderRadius: theme.shape.borderRadius,
  padding: `${theme.spacing(0.25)} ${theme.spacing(1)}`,
  boxShadow: `inset 0 -${theme.typography.pxToRem(1)} 0 ${theme.palette.divider}`,
  whiteSpace: 'nowrap',
}));
