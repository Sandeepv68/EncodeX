/**
 * @fileoverview First-run telemetry consent dialog for Microsoft Store builds.
 *
 * Store-distributed builds default telemetry off until the user answers. This
 * dialog explains what is collected, links the privacy policy, and persists the
 * choice through the combined telemetry consent IPC.
 */

import { useTranslation } from 'react-i18next';
import { Button, Link } from '@mui/material';
import { faShieldHalved, faXmark, faCheck } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import AppDialog from './AppDialog';
import { useSettingsStore } from '../stores/settingsStore';
import { useTermsStore } from '../stores/termsStore';
import { TelemetryConsentDescription } from '../styles/TelemetryConsentDialog.styles';

const PRIVACY_URL = 'https://encodex.in/privacy';

/**
 * Renders the first-run telemetry consent dialog for Store-managed builds.
 *
 * Persists the user's accept/decline choice and links to the privacy policy; hidden outside the Store consent flow.
 */
export default function TelemetryConsentDialog() {
  const { t } = useTranslation();
  const isStoreManagedBuild =
    typeof window.electronAPI?.isStoreManagedBuild === 'function' && window.electronAPI.isStoreManagedBuild() === true;
  const telemetryConsentAnswered = useSettingsStore((s) => s.telemetryConsentAnswered);
  const setTelemetryEnabled = useSettingsStore((s) => s.setTelemetryEnabled);
  const termsRequiresAcceptance = useTermsStore((s) => s.requiresAcceptance);

  const open = isStoreManagedBuild && !telemetryConsentAnswered && !termsRequiresAcceptance;

  const handleChoice = (enabled: boolean) => {
    setTelemetryEnabled(enabled);
  };

  return (
    <AppDialog
      open={open}
      onClose={() => undefined}
      title={t('telemetryConsent.title')}
      icon={<FontAwesomeIcon icon={faShieldHalved} />}
      showCloseButton={false}
      paperTestId="telemetry-consent-dialog"
      actions={
        <>
          <Button
            startIcon={<FontAwesomeIcon icon={faXmark} />}
            onClick={() => handleChoice(false)}
            color="inherit"
            variant="outlined"
            data-testid="telemetry-consent-decline"
          >
            {t('telemetryConsent.decline')}
          </Button>
          <Button
            startIcon={<FontAwesomeIcon icon={faCheck} />}
            onClick={() => handleChoice(true)}
            color="primary"
            variant="contained"
            data-testid="telemetry-consent-accept"
          >
            {t('telemetryConsent.accept')}
          </Button>
        </>
      }
    >
      <TelemetryConsentDescription variant="body2">{t('telemetryConsent.description')}</TelemetryConsentDescription>
      <Link href={PRIVACY_URL} target="_blank" rel="noreferrer noopener" underline="hover">
        {t('telemetryConsent.privacy')}
      </Link>
    </AppDialog>
  );
}
