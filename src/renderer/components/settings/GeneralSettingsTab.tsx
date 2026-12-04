/**
 * @fileoverview General tab of the Settings page.
 *
 * Holds the everyday appearance and app-behavior controls: the theme picker,
 * always-on-top, launch-at-login, desktop notifications, and the global output
 * folder used by every job that does not override it.
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Switch } from '@mui/material';
import { useSettingsStore } from '../../stores/settingsStore';
import { recordAnalyticsEvent } from '../../../shared/analytics/AnalyticsService';
import { createAnalyticsEvent } from '../../../shared/analytics/events';
import FilePathField from '../FilePathField';
import { SettingsFooterRow, SettingsSection, SettingsStackedSection } from '../../styles/Settings.styles';
import { ToggleRow } from '../../styles/form.styles';
import ThemeSettingsSection from './ThemeSettingsSection';
import SettingLabel from './SettingLabel';

/**
 * Renders the General settings tab.
 *
 * Every value is bound to `useSettingsStore`; the two behavior switches record
 * their existing analytics events unchanged.
 * @returns {JSX.Element} The General tab content.
 */
export default function GeneralSettingsTab() {
  const { t } = useTranslation();
  const isStoreManagedBuild =
    typeof window.electronAPI?.isStoreManagedBuild === 'function' && window.electronAPI.isStoreManagedBuild() === true;
  const alwaysOnTop = useSettingsStore((s) => s.alwaysOnTop);
  const launchAtLogin = useSettingsStore((s) => s.launchAtLogin);
  const desktopNotificationsEnabled = useSettingsStore((s) => s.desktopNotificationsEnabled);
  const setAlwaysOnTop = useSettingsStore((s) => s.setAlwaysOnTop);
  const setLaunchAtLogin = useSettingsStore((s) => s.setLaunchAtLogin);
  const setDesktopNotificationsEnabled = useSettingsStore((s) => s.setDesktopNotificationsEnabled);
  const outputFolder = useSettingsStore((s) => s.outputFolder);
  const defaultOutputFolder = useSettingsStore((s) => s.defaultOutputFolder);
  const setOutputFolder = useSettingsStore((s) => s.setOutputFolder);
  const [folderDraft, setFolderDraft] = useState(outputFolder);

  useEffect(() => setFolderDraft(outputFolder), [outputFolder]);

  return (
    <>
      <ThemeSettingsSection />
      <SettingsSection>
        <ToggleRow>
          <Switch
            checked={alwaysOnTop}
            onChange={(e) => {
              setAlwaysOnTop(e.target.checked);
              recordAnalyticsEvent(createAnalyticsEvent('always_on_top_toggled', { enabled: e.target.checked }));
            }}
            slotProps={{ input: { 'aria-label': t('settings.alwaysOnTop'), 'data-testid': 'settings-always-on-top' } }}
          />
          <SettingLabel text={t('settings.alwaysOnTop')} hint={t('settings.alwaysOnTopHint')} />
        </ToggleRow>
      </SettingsSection>
      {!isStoreManagedBuild && (
        <SettingsSection>
          <ToggleRow>
            <Switch
              checked={launchAtLogin}
              onChange={(e) => {
                setLaunchAtLogin(e.target.checked);
                recordAnalyticsEvent(createAnalyticsEvent('launch_at_login_toggled', { enabled: e.target.checked }));
              }}
              slotProps={{ input: { 'aria-label': t('settings.launchAtLogin'), 'data-testid': 'settings-launch-at-login' } }}
            />
            <SettingLabel text={t('settings.launchAtLogin')} hint={t('settings.launchAtLoginHint')} />
          </ToggleRow>
        </SettingsSection>
      )}
      <SettingsStackedSection>
        <FilePathField
          label={t('settings.outputFolder')}
          hint={t('settings.outputFolderHint')}
          value={folderDraft}
          placeholder={defaultOutputFolder || t('settings.outputFolderPlaceholder')}
          buttonLabel={t('settings.outputFolderBrowse')}
          onChange={setFolderDraft}
          onBlur={() => {
            if (folderDraft !== outputFolder) setOutputFolder(folderDraft);
          }}
          onBrowse={async () => {
            const folder = await window.electronAPI.selectDirectory();
            if (folder) setOutputFolder(folder);
          }}
          testId="settings-output-folder"
        />
        <SettingsFooterRow>
          <SettingLabel text={t('settings.outputFolderDefault', { folder: defaultOutputFolder })} hint={t('settings.outputFolderHint')} />
          <Button
            size="small"
            variant="text"
            disabled={!outputFolder}
            onClick={() => {
              setFolderDraft('');
              setOutputFolder('');
            }}
            data-testid="settings-output-folder-reset"
          >
            {t('settings.outputFolderReset')}
          </Button>
        </SettingsFooterRow>
      </SettingsStackedSection>
      <SettingsSection>
        <ToggleRow>
          <Switch
            checked={desktopNotificationsEnabled}
            onChange={(e) => setDesktopNotificationsEnabled(e.target.checked)}
            slotProps={{
              input: { 'aria-label': t('settings.desktopNotifications'), 'data-testid': 'settings-desktop-notifications' },
            }}
          />
          <SettingLabel text={t('settings.desktopNotifications')} hint={t('settings.desktopNotificationsHint')} />
        </ToggleRow>
      </SettingsSection>
    </>
  );
}
