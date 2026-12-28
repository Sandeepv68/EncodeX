/**
 * @fileoverview Transcoder backend availability section of the Advanced
 * settings tab.
 *
 * Shows one button-like tile per transcoder backend (FFmpeg API, FFmpeg CLI and
 * the BMF framework). Each tile carries the backend's mark and a beacon that
 * lights up when the backend is usable. Hovering a tile explains the
 * availability; clicking it opens a detail card that describes the backend and
 * lists the executables it needs together with where they were found on this
 * system (bundled with the app, on the PATH, or missing).
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton, Tooltip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotateRight } from '@fortawesome/free-solid-svg-icons';
import { TRANSCODER_TYPES } from '../../../shared/transcoder-constants';
import { useTranscoderBackends } from '../../hooks/useTranscoderBackends';
import { SettingsStackedSection } from '../../styles/Settings.styles';
import {
  BackendBinaryName,
  BackendBinaryPath,
  BackendBinaryRow,
  BackendBinaryList,
  BackendMissingList,
  BackendButton,
  BackendDetailCard,
  BackendDetailDescription,
  BackendDetailHeader,
  BackendDetailLabel,
  BackendDetailTitle,
  BackendLogoBox,
  BackendName,
  BackendSeparator,
  BackendSourceBadge,
  BackendsHeader,
  BackendsRow,
  StatusBeacon,
} from '../../styles/settings/TranscoderBackendsSection.styles';
import type { BackendBinary, TranscoderBackendStatus, TranscoderType } from '../../../shared/types';
import type { TranscoderBackendsSectionProps } from '../types';
import SettingLabel from './SettingLabel';
import TranscoderBackendLogo from './TranscoderBackendLogo';

/**
 * Returns the i18n key suffix of a backend (`FFMPEG` -> `ffmpeg`).
 * @param {TranscoderType} type - Backend identifier.
 * @returns {string} The lowercase key suffix.
 */
function backendKey(type: TranscoderType): string {
  return type.toLowerCase();
}

/**
 * Renders the availability of the transcoder backends.
 * @param {TranscoderBackendsSectionProps} props - Component props.
 * @param {boolean} props.active - True when the section is on the visible tab.
 * @returns {JSX.Element} The backend availability section.
 */
export default function TranscoderBackendsSection({ active }: TranscoderBackendsSectionProps) {
  const { t } = useTranslation();
  const { statuses, failed, refresh } = useTranscoderBackends(active);
  const [selected, setSelected] = useState<TranscoderType | null>(null);

  /**
   * Finds the reported status of a backend.
   * @param {TranscoderType} type - Backend identifier.
   * @returns {TranscoderBackendStatus | undefined} The status, when known.
   */
  const statusFor = (type: TranscoderType): TranscoderBackendStatus | undefined => statuses.find((status) => status.type === type);

  /**
   * Returns the beacon state of a backend.
   * @param {TranscoderType} type - Backend identifier.
   * @returns {'available' | 'unavailable' | 'checking'} The beacon state.
   */
  const beaconFor = (type: TranscoderType): 'available' | 'unavailable' | 'checking' => {
    const status = statusFor(type);
    if (!status) return 'checking';
    return status.available ? 'available' : 'unavailable';
  };

  /**
   * Returns the tooltip explaining a backend's availability.
   * @param {TranscoderType} type - Backend identifier.
   * @returns {string} The tooltip text.
   */
  const tooltipFor = (type: TranscoderType): string => {
    const name = t(`settings.transcoderBackends.names.${backendKey(type)}`);
    if (failed) return t('settings.transcoderBackends.tooltipFailed');
    const status = statusFor(type);
    if (!status) return t('settings.transcoderBackends.tooltipChecking');
    if (status.available) return t('settings.transcoderBackends.tooltipAvailable', { name });
    return t('settings.transcoderBackends.tooltipUnavailable', { name, missing: status.missing.join(', ') });
  };

  /**
   * Returns the label describing where an executable was found.
   * @param {BackendBinary} binary - The executable's resolved location.
   * @returns {string} The translated source label.
   */
  const sourceLabel = (binary: BackendBinary): string => {
    if (binary.source === 'bundled') return t('settings.transcoderBackends.sourceBundled');
    if (binary.source === 'path') return t('settings.transcoderBackends.sourcePath');
    return t('settings.transcoderBackends.sourceMissing');
  };

  const selectedStatus = selected ? statusFor(selected) : undefined;

  return (
    <SettingsStackedSection data-testid="settings-transcoder-backends">
      <BackendsHeader>
        <SettingLabel text={t('settings.transcoderBackends.title')} hint={t('settings.transcoderBackends.hint')} />
        <Tooltip title={t('settings.transcoderBackends.refresh')}>
          <IconButton
            size="small"
            aria-label={t('settings.transcoderBackends.refresh')}
            data-testid="settings-transcoder-backends-refresh"
            onClick={refresh}
          >
            <FontAwesomeIcon icon={faRotateRight} />
          </IconButton>
        </Tooltip>
      </BackendsHeader>

      <BackendsRow>
        {TRANSCODER_TYPES.map((type) => (
          <Tooltip key={type} title={tooltipFor(type)}>
            <BackendButton
              type="button"
              $selected={selected === type}
              aria-expanded={selected === type}
              data-testid={`settings-backend-${type}`}
              onClick={() => setSelected((current) => (current === type ? null : type))}
            >
              <BackendLogoBox>
                <TranscoderBackendLogo type={type} />
              </BackendLogoBox>
              <BackendSeparator aria-hidden="true" />
              <BackendName>{t(`settings.transcoderBackends.names.${backendKey(type)}`)}</BackendName>
              <StatusBeacon $state={beaconFor(type)} data-testid={`settings-backend-${type}-beacon`} />
            </BackendButton>
          </Tooltip>
        ))}
      </BackendsRow>

      {selected && (
        <BackendDetailCard data-testid={`settings-backend-${selected}-details`}>
          <BackendDetailHeader>
            <BackendLogoBox>
              <TranscoderBackendLogo type={selected} size={22} />
            </BackendLogoBox>
            <BackendDetailTitle variant="body1">{t(`settings.transcoderBackends.names.${backendKey(selected)}`)}</BackendDetailTitle>
            {selectedStatus && (
              <BackendSourceBadge $available={selectedStatus.available}>
                {selectedStatus.available ? t('settings.transcoderBackends.available') : t('settings.transcoderBackends.unavailable')}
              </BackendSourceBadge>
            )}
          </BackendDetailHeader>

          <BackendDetailDescription variant="body2">
            {t(`settings.transcoderBackends.descriptions.${backendKey(selected)}`)}
          </BackendDetailDescription>

          {!selectedStatus && (
            <BackendDetailDescription variant="body2">{t('settings.transcoderBackends.tooltipFailed')}</BackendDetailDescription>
          )}

          {selectedStatus && (
            <>
              <BackendDetailLabel variant="body2">{t('settings.transcoderBackends.location')}</BackendDetailLabel>
              <BackendBinaryList>
                {selectedStatus.binaries.map((binary) => (
                  <BackendBinaryRow key={binary.command}>
                    <BackendBinaryName variant="body2">{binary.command}</BackendBinaryName>
                    <BackendSourceBadge $available={binary.source !== 'missing'}>{sourceLabel(binary)}</BackendSourceBadge>
                    <BackendBinaryPath variant="body2" title={binary.path ?? undefined}>
                      {binary.path ?? t('settings.transcoderBackends.notFound')}
                    </BackendBinaryPath>
                  </BackendBinaryRow>
                ))}
              </BackendBinaryList>

              {selectedStatus.missing.length > 0 && (
                <>
                  <BackendDetailLabel variant="body2">{t('settings.transcoderBackends.missingLabel')}</BackendDetailLabel>
                  <BackendMissingList variant="body2">{selectedStatus.missing.join(', ')}</BackendMissingList>
                </>
              )}
            </>
          )}
        </BackendDetailCard>
      )}
    </SettingsStackedSection>
  );
}
