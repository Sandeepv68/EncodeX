import { styled } from '@mui/material/styles';
import { Typography } from '@mui/material';

/** Description shown above the telemetry privacy-policy link. */
export const TelemetryConsentDescription = styled(Typography)(({ theme }) => ({
  marginBottom: theme.spacing(1.5),
}));
