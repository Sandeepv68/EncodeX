/**
 * @fileoverview Application footer bar.
 *
 * Renders the bottom footer of the app showing the localized application name
 * and current version (read from package.json), alongside a localized
 * "powered by" label and the FFmpeg banner image.
 *
 * The footer also hosts the always-visible update widget next to the version:
 *  - a spinner while checking for updates,
 *  - a link when an update is available (reopens the dialog),
 *  - a thin live progress bar with a cancel button while a background download
 *    is running,
 *  - a ready-to-install banner with "Install & Restart" / "Install on Next
 *    Restart" actions once the installer is downloaded,
 *  - a pending-install notice with a cancel action when a restart install is
 *    armed.
 *
 * The footer is rendered once in the root layout and provides a lightweight,
 * always-visible attribution strip. It has no props and no state.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tooltip } from '@mui/material';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import ffmpegBanner from '../../../assets/ffmpeg_banner.png';
import pkg from '../../../package.json';
import { useUpdateStore } from '../stores/updateStore';
import { notify, TOAST_DURATION } from '../utils/notify';
import {
  FooterBox,
  FooterVersionText,
  FooterLeft,
  FooterRight,
  FfmpegBanner,
  UpdateLoader,
  UpdateLink,
  UpdateWidget,
  UpdateWidgetText,
  UpdateProgressTrack,
  UpdateActionButton,
  UpdateIconButton,
} from '../styles/Footer.styles';

/**
 * Renders the application footer.
 *
 * Displays the localized app name joined with the installed version from
 * `package.json` on the left, and on the right the localized "powered by" text
 * followed by the FFmpeg banner image. Both sides use the caption variant with
 * secondary text color via the shared FooterVersionText style. The update
 * widget is inline with the left side and reflects the update store status.
 *
 * @returns {JSX.Element} The footer bar.
 */
const STORE_MANAGED_NOTICE_MS = 20_000;

/**
 * Renders the app footer with version info and update status/actions.
 *
 * Shows Store-managed build notices when applicable and surfaces update check, download,
 * install, and restart-scheduled controls based on the update store state.
 */
export default function Footer() {
  const { t } = useTranslation();
  const isStoreManagedBuild =
    typeof window.electronAPI?.isStoreManagedBuild === 'function' && window.electronAPI.isStoreManagedBuild() === true;
  const [showStoreManagedNotice, setShowStoreManagedNotice] = useState(isStoreManagedBuild);
  const status = useUpdateStore((s) => s.status);
  const info = useUpdateStore((s) => s.info);
  const progress = useUpdateStore((s) => s.progress);
  const scheduledVersion = useUpdateStore((s) => s.scheduledVersion);
  const openDialog = useUpdateStore((s) => s.openDialog);
  const downloadUpdate = useUpdateStore((s) => s.downloadUpdate);
  const cancelDownload = useUpdateStore((s) => s.cancelDownload);
  const installUpdate = useUpdateStore((s) => s.installUpdate);
  const installOnRestart = useUpdateStore((s) => s.installOnRestart);
  const cancelRestartInstall = useUpdateStore((s) => s.cancelRestartInstall);
  const shownAvailableToastRef = useRef(false);
  const shownDownloadedToastRef = useRef(false);

  useEffect(() => {
    if (!isStoreManagedBuild) {
      setShowStoreManagedNotice(false);
      return;
    }

    setShowStoreManagedNotice(true);
    const timer = window.setTimeout(() => setShowStoreManagedNotice(false), STORE_MANAGED_NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [isStoreManagedBuild]);

  useEffect(() => {
    if (isStoreManagedBuild) return;
    if (status !== 'available') {
      shownAvailableToastRef.current = false;
    }
    if (status !== 'downloaded') {
      shownDownloadedToastRef.current = false;
    }
    if (status === 'available' && info && !shownAvailableToastRef.current) {
      shownAvailableToastRef.current = true;
      notify.info('toast.updateAvailable', {
        values: { version: info.version },
        duration: TOAST_DURATION.long,
        action: {
          labelKey: 'toast.updateNow',
          onClick: () => {
            openDialog();
            downloadUpdate();
          },
        },
      });
    }
    if (status === 'downloaded' && info && !shownDownloadedToastRef.current) {
      shownDownloadedToastRef.current = true;
      notify.info('toast.updateDownloaded', {
        values: { version: info.version },
        duration: TOAST_DURATION.updateReady,
        action: {
          labelKey: 'toast.viewUpdate',
          onClick: () => {
            openDialog();
          },
        },
      });
    }
  }, [isStoreManagedBuild, status, info, t, openDialog, downloadUpdate]);

  return (
    <FooterBox>
      <FooterLeft>
        <FooterVersionText variant="caption" color="text.secondary">
          {t('app.name')} {t('footer.version', { version: pkg.version })}
        </FooterVersionText>
        {showStoreManagedNotice && (
          <>
            <FooterVersionText variant="caption" color="text.secondary">
              |
            </FooterVersionText>
            <FooterVersionText variant="caption" color="text.secondary" data-testid="footer-store-managed">
              {t('update.storeManaged')}
            </FooterVersionText>
          </>
        )}
        {!isStoreManagedBuild && status === 'checking' && (
          <>
            <FooterVersionText variant="caption" color="text.secondary">
              |
            </FooterVersionText>
            <UpdateLoader size={14} aria-label={t('footer.checkingForUpdates')} />
            <FooterVersionText variant="caption" color="text.secondary">
              {t('footer.checkingForUpdates')}
            </FooterVersionText>
          </>
        )}
        {!isStoreManagedBuild && status === 'available' && info && (
          <>
            <FooterVersionText variant="caption" color="text.secondary">
              |
            </FooterVersionText>
            <UpdateLink variant="caption" onClick={openDialog}>
              {t('footer.updateAvailable', {
                version: info.version,
              })}
            </UpdateLink>
          </>
        )}
        {!isStoreManagedBuild && status === 'downloading' && (
          <>
            <FooterVersionText variant="caption" color="text.secondary">
              |
            </FooterVersionText>
            <UpdateWidget data-testid="footer-update-downloading">
              <UpdateProgressTrack variant="determinate" value={progress?.percent ?? 0} />
              <UpdateLink variant="caption" onClick={openDialog}>
                {t('footer.downloading', {
                  version: info?.version,
                  percent: progress?.percent ?? 0,
                })}
              </UpdateLink>
              <Tooltip title={t('update.cancelDownload')}>
                <UpdateIconButton size="small" onClick={cancelDownload} aria-label={t('update.cancelDownload')}>
                  <FontAwesomeIcon icon={faXmark} />
                </UpdateIconButton>
              </Tooltip>
            </UpdateWidget>
          </>
        )}
        {!isStoreManagedBuild && status === 'downloaded' && (
          <>
            <FooterVersionText variant="caption" color="text.secondary">
              |
            </FooterVersionText>
            <UpdateWidget data-testid="footer-update-ready">
              <UpdateWidgetText variant="caption" color="text.secondary">
                {t('footer.updateReady', {
                  version: info?.version,
                })}
              </UpdateWidgetText>
              <UpdateActionButton size="small" variant="contained" onClick={installUpdate}>
                {t('update.installRestart')}
              </UpdateActionButton>
              <UpdateActionButton size="small" onClick={installOnRestart}>
                {t('update.installOnRestart')}
              </UpdateActionButton>
            </UpdateWidget>
          </>
        )}
        {!isStoreManagedBuild && status === 'restart-scheduled' && (
          <>
            <FooterVersionText variant="caption" color="text.secondary">
              |
            </FooterVersionText>
            <UpdateWidget data-testid="footer-restart-scheduled">
              <UpdateWidgetText variant="caption" color="text.secondary">
                {t('footer.installScheduled', {
                  version: scheduledVersion || info?.version,
                })}
              </UpdateWidgetText>
              <UpdateActionButton size="small" onClick={cancelRestartInstall}>
                {t('update.cancelRestartInstall')}
              </UpdateActionButton>
            </UpdateWidget>
          </>
        )}
        {!isStoreManagedBuild && status === 'error' && (
          <>
            <FooterVersionText variant="caption" color="text.secondary">
              |
            </FooterVersionText>
            <UpdateLink variant="caption" onClick={openDialog}>
              {t('update.error')}
            </UpdateLink>
          </>
        )}
      </FooterLeft>
      <FooterRight>
        <FooterVersionText variant="caption" color="text.secondary">
          {t('footer.poweredBy')}
        </FooterVersionText>
        <FfmpegBanner src={ffmpegBanner} alt="FFmpeg" />
      </FooterRight>
    </FooterBox>
  );
}
