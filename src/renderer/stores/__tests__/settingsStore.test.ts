import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  useSettingsStore,
  readStoredHwAccel,
  readStoredQueueConcurrency,
  readStoredWhenDone,
  readStoredDrawerCondensed,
  readStoredDesktopNotifications,
} from '../settingsStore';
import { TRANSCODER_TYPES } from '../../../shared/transcoder-constants';
import { expectAppLog } from '../../../test-utils/crash-tripwire';
import {
  HWACCEL_DEFAULTS,
  HWACCEL_MODES,
  HWACCEL_STORAGE_KEY,
  ENCODER_TYPES,
  ENCODER_TYPE_DEFAULT,
} from '../../../shared/hwaccel-settings';
import {
  QUEUE_CONCURRENCY_STORAGE_KEY,
  DEFAULT_QUEUE_CONCURRENCY,
  MAX_QUEUE_CONCURRENCY,
  LAUNCH_AT_LOGIN_STORAGE_KEY,
  WHEN_DONE_STORAGE_KEY,
  DEFAULT_WHEN_DONE_ACTION,
  DRAWER_CONDENSED_STORAGE_KEY,
  DEFAULT_DRAWER_CONDENSED,
  DESKTOP_NOTIFICATIONS_STORAGE_KEY,
} from '../../../shared/constants';

describe('settingsStore', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.setState({
      transcoder: TRANSCODER_TYPES[0],
      hardwareAcceleration: HWACCEL_DEFAULTS.ENABLED,
      hwaccelMode: HWACCEL_DEFAULTS.MODE,
      encoderType: ENCODER_TYPE_DEFAULT,
      alwaysOnTop: false,
      drawerCondensed: DEFAULT_DRAWER_CONDENSED,
      launchAtLogin: false,
      outputFolder: '',
      defaultOutputFolder: '',
      desktopNotificationsEnabled: false,
      monitoringEnabled: true,
      analyticsEnabled: true,
      queueConcurrency: DEFAULT_QUEUE_CONCURRENCY,
      whenDone: DEFAULT_WHEN_DONE_ACTION,
      mcpEnabled: false,
      mcpPort: 8765,
      mcpToken: '',
    });
  });

  it('persists a trimmed global output folder through the bridge', async () => {
    useSettingsStore.setState({ defaultOutputFolder: '/media/Videos/EncodeX' });
    const setOutputFolder = vi.mocked(window.electronAPI.setOutputFolder);
    setOutputFolder.mockResolvedValue('/out/EncodeX');
    useSettingsStore.getState().setOutputFolder('  /out/EncodeX  ');
    await vi.waitFor(() => expect(useSettingsStore.getState().outputFolder).toBe('/out/EncodeX'));
    expect(setOutputFolder).toHaveBeenCalledWith('/out/EncodeX');
  });

  it('falls back to the OS default when the global output folder is cleared', async () => {
    useSettingsStore.setState({ defaultOutputFolder: '/media/Movies/EncodeX' });
    vi.mocked(window.electronAPI.setOutputFolder).mockResolvedValue('');
    useSettingsStore.getState().setOutputFolder('');
    await vi.waitFor(() => expect(useSettingsStore.getState().outputFolder).toBe('/media/Movies/EncodeX'));
  });

  it('falls back locally when the output-folder bridge is unavailable', () => {
    const electronAPI = window.electronAPI;
    Object.defineProperty(window, 'electronAPI', { value: {}, writable: true });
    useSettingsStore.setState({ defaultOutputFolder: '/default/EncodeX', outputFolder: '/previous' });
    useSettingsStore.getState().setOutputFolder('/custom');
    expect(useSettingsStore.getState().outputFolder).toBe('/custom');
    Object.defineProperty(window, 'electronAPI', { value: electronAPI, writable: true });
  });

  it('keeps the previous output folder when persistence fails', async () => {
    expectAppLog('warn', 'renderer/stores/settingsStore');
    useSettingsStore.setState({ outputFolder: '/previous', defaultOutputFolder: '/default/EncodeX' });
    vi.mocked(window.electronAPI.setOutputFolder).mockRejectedValue(new Error('boom'));
    useSettingsStore.getState().setOutputFolder('/custom');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(useSettingsStore.getState().outputFolder).toBe('/previous');
  });

  it('tolerates output-folder hydration rejection', async () => {
    expectAppLog('warn', 'renderer/stores/settingsStore');
    const originalElectronAPI = window.electronAPI;
    vi.resetModules();
    const electronAPI = {
      ...originalElectronAPI,
      getOutputFolder: vi.fn().mockRejectedValue(new Error('boom')),
      getDefaultOutputFolder: vi.fn().mockResolvedValue('/default/EncodeX'),
    };
    Object.defineProperty(window, 'electronAPI', { value: electronAPI, writable: true });
    const mod = await import('../settingsStore');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(mod.useSettingsStore.getState().defaultOutputFolder).toBe('');
    Object.defineProperty(window, 'electronAPI', { value: originalElectronAPI, writable: true });
  });

  it('defaults transcoder to the first type', () => {
    expect(useSettingsStore.getState().transcoder).toBe(TRANSCODER_TYPES[0]);
  });

  it('setTranscoder updates the value', () => {
    useSettingsStore.getState().setTranscoder('BMF');
    expect(useSettingsStore.getState().transcoder).toBe('BMF');
  });

  it('defaults hardware acceleration to enabled with automatic mode', () => {
    expect(useSettingsStore.getState().hardwareAcceleration).toBe(HWACCEL_DEFAULTS.ENABLED);
    expect(useSettingsStore.getState().hwaccelMode).toBe(HWACCEL_DEFAULTS.MODE);
    expect(useSettingsStore.getState().encoderType).toBe(ENCODER_TYPE_DEFAULT);
  });

  it('setHardwareAcceleration updates the value and persists it', () => {
    useSettingsStore.getState().setHardwareAcceleration(false);
    expect(useSettingsStore.getState().hardwareAcceleration).toBe(false);
    const stored = JSON.parse(localStorage.getItem(HWACCEL_STORAGE_KEY) as string);
    expect(stored.hardwareAcceleration).toBe(false);
  });

  it('setHwaccelMode updates the value and persists it', () => {
    useSettingsStore.getState().setHwaccelMode('encode');
    expect(useSettingsStore.getState().hwaccelMode).toBe('encode');
    const stored = JSON.parse(localStorage.getItem(HWACCEL_STORAGE_KEY) as string);
    expect(stored.hwaccelMode).toBe('encode');
  });

  it('setEncoderType updates the value and persists it', () => {
    useSettingsStore.getState().setEncoderType('hardware');
    expect(useSettingsStore.getState().encoderType).toBe('hardware');
    const stored = JSON.parse(localStorage.getItem(HWACCEL_STORAGE_KEY) as string);
    expect(stored.encoderType).toBe('hardware');
  });

  it('defaults queue concurrency to one', () => {
    expect(useSettingsStore.getState().queueConcurrency).toBe(DEFAULT_QUEUE_CONCURRENCY);
  });

  it('defaults launch-at-login to false', () => {
    expect(useSettingsStore.getState().launchAtLogin).toBe(false);
  });

  it('setDrawerCondensed updates the value and persists it', () => {
    useSettingsStore.getState().setDrawerCondensed(false);
    expect(useSettingsStore.getState().drawerCondensed).toBe(false);
    expect(localStorage.getItem(DRAWER_CONDENSED_STORAGE_KEY)).toBe('false');

    useSettingsStore.getState().setDrawerCondensed(true);
    expect(useSettingsStore.getState().drawerCondensed).toBe(true);
    expect(localStorage.getItem(DRAWER_CONDENSED_STORAGE_KEY)).toBe('true');
  });

  it('setLaunchAtLogin updates the value and persists it', () => {
    const spy = vi.fn();
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, setLaunchAtLogin: spy },
      writable: true,
    });
    useSettingsStore.getState().setLaunchAtLogin(true);
    expect(useSettingsStore.getState().launchAtLogin).toBe(true);
    expect(localStorage.getItem(LAUNCH_AT_LOGIN_STORAGE_KEY)).toBe('true');
    expect(spy).toHaveBeenCalledWith(true);
  });

  it('setQueueConcurrency updates the value and persists it', () => {
    useSettingsStore.getState().setQueueConcurrency(3);
    expect(useSettingsStore.getState().queueConcurrency).toBe(3);
    expect(localStorage.getItem(QUEUE_CONCURRENCY_STORAGE_KEY)).toBe('3');
  });

  it('defaults the when-done action to none', () => {
    expect(useSettingsStore.getState().whenDone).toBe(DEFAULT_WHEN_DONE_ACTION);
  });

  it('setWhenDone updates the value, persists it, and forwards it to the main process', () => {
    const spy = vi.fn();
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, queueSetWhenDone: spy },
      writable: true,
    });
    useSettingsStore.getState().setWhenDone('shutdown_force');
    expect(useSettingsStore.getState().whenDone).toBe('shutdown_force');
    expect(JSON.parse(localStorage.getItem(WHEN_DONE_STORAGE_KEY) as string)).toBe('shutdown_force');
    expect(spy).toHaveBeenCalledWith('shutdown_force');
  });

  it('migrates a legacy enabled when-done config to the matching action', () => {
    localStorage.setItem(WHEN_DONE_STORAGE_KEY, JSON.stringify({ enabled: true, action: 'shutdown', force: true }));
    expect(readStoredWhenDone()).toBe('shutdown_force');
  });

  it('migrates a legacy disabled when-done config to none', () => {
    localStorage.setItem(WHEN_DONE_STORAGE_KEY, JSON.stringify({ enabled: false, action: 'sleep', force: false }));
    expect(readStoredWhenDone()).toBe('none');
  });

  it('falls back to none for an unknown persisted when-done value', () => {
    localStorage.setItem(WHEN_DONE_STORAGE_KEY, JSON.stringify('explode'));
    expect(readStoredWhenDone()).toBe('none');
  });

  it('defaults monitoring consent to enabled', () => {
    expect(useSettingsStore.getState().monitoringEnabled).toBe(true);
  });

  it('setMonitoringEnabled forwards the flag and adopts the authoritative result', async () => {
    const spy = vi
      .fn()
      .mockResolvedValueOnce({ enabled: false, backend: 'sentry' })
      .mockResolvedValueOnce({ enabled: true, backend: 'sentry' });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, monitoringSetEnabled: spy },
      writable: true,
    });
    await useSettingsStore.getState().setMonitoringEnabled(false);
    expect(useSettingsStore.getState().monitoringEnabled).toBe(false);
    expect(spy).toHaveBeenCalledWith(false);

    await useSettingsStore.getState().setMonitoringEnabled(true);
    expect(useSettingsStore.getState().monitoringEnabled).toBe(true);
    expect(spy).toHaveBeenLastCalledWith(true);
  });

  it('keeps the previous consent when the main-process call fails', async () => {
    expectAppLog('warn', 'renderer/stores/settingsStore');

    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, monitoringSetEnabled: vi.fn().mockRejectedValue(new Error('ipc down')) },
      writable: true,
    });
    await useSettingsStore.getState().setMonitoringEnabled(false);
    expect(useSettingsStore.getState().monitoringEnabled).toBe(true);
  });

  it('hydrates monitoring consent from the main process at load', async () => {
    vi.resetModules();
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { monitoringGetState: vi.fn().mockResolvedValue({ enabled: false, backend: 'noop' }) },
      writable: true,
    });
    const { useSettingsStore: fresh } = await import('../settingsStore');
    await vi.waitFor(() => expect(fresh.getState().monitoringEnabled).toBe(false));
  });

  it('defaults the analytics consent to enabled', () => {
    expect(useSettingsStore.getState().analyticsEnabled).toBe(true);
  });

  it('setTelemetryConsentAnswered stores explicit boolean answers', () => {
    useSettingsStore.getState().setTelemetryConsentAnswered(false);
    expect(useSettingsStore.getState().telemetryConsentAnswered).toBe(false);
    useSettingsStore.getState().setTelemetryConsentAnswered(true);
    expect(useSettingsStore.getState().telemetryConsentAnswered).toBe(true);
  });

  it('defaults desktop notifications to disabled', () => {
    expect(useSettingsStore.getState().desktopNotificationsEnabled).toBe(false);
  });

  it('setDesktopNotificationsEnabled updates state, persists, and forwards to main', () => {
    const spy = vi.fn().mockResolvedValue({ enabled: true, supported: true });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, notificationsSetEnabled: spy },
      writable: true,
    });
    useSettingsStore.getState().setDesktopNotificationsEnabled(true);
    expect(useSettingsStore.getState().desktopNotificationsEnabled).toBe(true);
    expect(localStorage.getItem(DESKTOP_NOTIFICATIONS_STORAGE_KEY)).toBe('true');
    expect(spy).toHaveBeenCalledWith(true);
  });

  it('setTelemetryEnabled forwards the flag to both IPC channels and adopts both results', async () => {
    const analyticsSpy = vi
      .fn()
      .mockResolvedValueOnce({ enabled: false, backend: 'aptabase' })
      .mockResolvedValueOnce({ enabled: true, backend: 'aptabase' });
    const monitoringSpy = vi
      .fn()
      .mockResolvedValueOnce({ enabled: false, backend: 'sentry' })
      .mockResolvedValueOnce({ enabled: true, backend: 'sentry' });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, analyticsSetEnabled: analyticsSpy, monitoringSetEnabled: monitoringSpy },
      writable: true,
    });
    useSettingsStore.getState().setTelemetryEnabled(false);
    await vi.waitFor(() => expect(useSettingsStore.getState().analyticsEnabled).toBe(false));
    expect(useSettingsStore.getState().monitoringEnabled).toBe(false);
    expect(analyticsSpy).toHaveBeenCalledWith(false);
    expect(monitoringSpy).toHaveBeenCalledWith(false);

    useSettingsStore.getState().setTelemetryEnabled(true);
    await vi.waitFor(() => expect(useSettingsStore.getState().analyticsEnabled).toBe(true));
    expect(useSettingsStore.getState().monitoringEnabled).toBe(true);
    expect(analyticsSpy).toHaveBeenLastCalledWith(true);
    expect(monitoringSpy).toHaveBeenLastCalledWith(true);
  });

  it('keeps the previous telemetry consent when either main-process call fails', async () => {
    expectAppLog('warn', 'renderer/stores/settingsStore');

    Object.defineProperty(globalThis, 'electronAPI', {
      value: {
        ...window.electronAPI,
        analyticsSetEnabled: vi.fn().mockRejectedValue(new Error('ipc down')),
        monitoringSetEnabled: vi.fn().mockResolvedValue({ enabled: true, backend: 'sentry' }),
      },
      writable: true,
    });
    useSettingsStore.getState().setTelemetryEnabled(false);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(useSettingsStore.getState().analyticsEnabled).toBe(true);
    expect(useSettingsStore.getState().monitoringEnabled).toBe(true);
  });

  it('hydrates analytics consent from the main process at load', async () => {
    vi.resetModules();
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { analyticsGetState: vi.fn().mockResolvedValue({ enabled: false, backend: 'noop' }) },
      writable: true,
    });
    const { useSettingsStore: fresh } = await import('../settingsStore');
    await vi.waitFor(() => expect(fresh.getState().analyticsEnabled).toBe(false));
  });

  it('defaults the MCP server to disabled on the default port with no token', () => {
    expect(useSettingsStore.getState().mcpEnabled).toBe(false);
    expect(useSettingsStore.getState().mcpPort).toBe(8765);
    expect(useSettingsStore.getState().mcpToken).toBe('');
  });

  it('setMcpEnabled forwards the full snapshot and adopts the sanitized result', async () => {
    const spy = vi.fn().mockResolvedValue({ enabled: true, port: 9000, token: 'abc' });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, mcpSetSettings: spy },
      writable: true,
    });
    useSettingsStore.getState().setMcpEnabled(true);
    expect(spy).toHaveBeenCalledWith({ enabled: true, port: 8765, token: '' });
    await vi.waitFor(() => expect(useSettingsStore.getState().mcpEnabled).toBe(true));
    expect(useSettingsStore.getState().mcpPort).toBe(9000);
    expect(useSettingsStore.getState().mcpToken).toBe('abc');
  });

  it('setMcpPort forwards the merged snapshot and adopts the clamped port', async () => {
    useSettingsStore.setState({ mcpEnabled: true, mcpPort: 8765, mcpToken: '' });
    const spy = vi.fn().mockResolvedValue({ enabled: true, port: 1024, token: '' });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, mcpSetSettings: spy },
      writable: true,
    });
    useSettingsStore.getState().setMcpPort(50);
    expect(spy).toHaveBeenCalledWith({ enabled: true, port: 50, token: '' });
    await vi.waitFor(() => expect(useSettingsStore.getState().mcpPort).toBe(1024));
  });

  it('setMcpToken forwards the merged snapshot and adopts the result', async () => {
    const spy = vi.fn().mockResolvedValue({ enabled: false, port: 8765, token: 'tok' });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, mcpSetSettings: spy },
      writable: true,
    });
    useSettingsStore.getState().setMcpToken('tok');
    expect(spy).toHaveBeenCalledWith({ enabled: false, port: 8765, token: 'tok' });
    await vi.waitFor(() => expect(useSettingsStore.getState().mcpToken).toBe('tok'));
  });

  it('keeps the previous MCP state when the main-process call fails', async () => {
    expectAppLog('warn', 'renderer/stores/settingsStore');

    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, mcpSetSettings: vi.fn().mockRejectedValue(new Error('ipc down')) },
      writable: true,
    });
    useSettingsStore.getState().setMcpEnabled(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(useSettingsStore.getState().mcpEnabled).toBe(false);
  });

  it('hydrates the MCP settings from the main process at load', async () => {
    vi.resetModules();
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { mcpGetSettings: vi.fn().mockResolvedValue({ enabled: true, port: 9000, token: 'secret' }) },
      writable: true,
    });
    const { useSettingsStore: fresh } = await import('../settingsStore');
    await vi.waitFor(() => expect(fresh.getState().mcpEnabled).toBe(true));
    expect(fresh.getState().mcpPort).toBe(9000);
    expect(fresh.getState().mcpToken).toBe('secret');
  });
});

describe('readStoredHwAccel', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns defaults when nothing is stored', () => {
    expect(readStoredHwAccel()).toEqual({ hardwareAcceleration: true, hwaccelMode: 'auto', encoderType: 'auto' });
  });

  it('reads persisted hardware acceleration settings', () => {
    localStorage.setItem(
      HWACCEL_STORAGE_KEY,
      JSON.stringify({ hardwareAcceleration: false, hwaccelMode: 'encode', encoderType: 'software' }),
    );
    expect(readStoredHwAccel()).toEqual({ hardwareAcceleration: false, hwaccelMode: 'encode', encoderType: 'software' });
  });

  it('falls back to defaults for an unknown stored mode', () => {
    localStorage.setItem(HWACCEL_STORAGE_KEY, JSON.stringify({ hardwareAcceleration: true, hwaccelMode: 'bogus', encoderType: 'bogus' }));
    const stored = readStoredHwAccel();
    expect(stored.hwaccelMode).toBe(HWACCEL_DEFAULTS.MODE);
    expect(stored.encoderType).toBe(ENCODER_TYPE_DEFAULT);
    expect(HWACCEL_MODES).toContain(stored.hwaccelMode);
    expect(ENCODER_TYPES).toContain(stored.encoderType);
  });

  it('falls back to defaults for corrupted storage', () => {
    expectAppLog('warn', 'renderer/stores/settingsStore');

    localStorage.setItem(HWACCEL_STORAGE_KEY, '{ not json');
    expect(readStoredHwAccel()).toEqual({ hardwareAcceleration: true, hwaccelMode: 'auto', encoderType: 'auto' });
  });
});

describe('readStoredQueueConcurrency', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns the default when nothing is stored', () => {
    expect(readStoredQueueConcurrency()).toBe(DEFAULT_QUEUE_CONCURRENCY);
  });

  it('reads a persisted concurrency value', () => {
    localStorage.setItem(QUEUE_CONCURRENCY_STORAGE_KEY, '3');
    expect(readStoredQueueConcurrency()).toBe(3);
  });

  it('clamps an out-of-range stored value to the maximum', () => {
    localStorage.setItem(QUEUE_CONCURRENCY_STORAGE_KEY, String(MAX_QUEUE_CONCURRENCY + 10));
    expect(readStoredQueueConcurrency()).toBe(MAX_QUEUE_CONCURRENCY);
  });

  it('clamps a stored value below one to the minimum', () => {
    localStorage.setItem(QUEUE_CONCURRENCY_STORAGE_KEY, '0');
    expect(readStoredQueueConcurrency()).toBe(DEFAULT_QUEUE_CONCURRENCY);
  });

  it('falls back to the default for a non-numeric value', () => {
    localStorage.setItem(QUEUE_CONCURRENCY_STORAGE_KEY, 'abc');
    expect(readStoredQueueConcurrency()).toBe(DEFAULT_QUEUE_CONCURRENCY);
  });
});

describe('readStoredWhenDone', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns the defaults when nothing is stored', () => {
    expect(readStoredWhenDone()).toBe(DEFAULT_WHEN_DONE_ACTION);
  });

  it('reads a persisted when-done action', () => {
    localStorage.setItem(WHEN_DONE_STORAGE_KEY, JSON.stringify('hibernate'));
    expect(readStoredWhenDone()).toBe('hibernate');
  });

  it('falls back to the default action for an unknown action', () => {
    localStorage.setItem(WHEN_DONE_STORAGE_KEY, JSON.stringify('bogus'));
    expect(readStoredWhenDone()).toBe(DEFAULT_WHEN_DONE_ACTION);
  });

  it('falls back to defaults for corrupted storage', () => {
    expectAppLog('warn', 'renderer/stores/settingsStore');

    localStorage.setItem(WHEN_DONE_STORAGE_KEY, '{ not json');
    expect(readStoredWhenDone()).toBe(DEFAULT_WHEN_DONE_ACTION);
  });

  it('migrates a legacy enabled action to the matching when-done action', () => {
    localStorage.setItem(WHEN_DONE_STORAGE_KEY, JSON.stringify({ enabled: true, action: 'sleep', force: false }));
    expect(readStoredWhenDone()).toBe('sleep');
  });

  it('falls back to the default action for an unknown legacy action', () => {
    localStorage.setItem(WHEN_DONE_STORAGE_KEY, JSON.stringify({ enabled: true, action: 'explode', force: false }));
    expect(readStoredWhenDone()).toBe(DEFAULT_WHEN_DONE_ACTION);
  });
});

describe('readStoredDrawerCondensed', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults to a condensed drawer when nothing is stored', () => {
    expect(readStoredDrawerCondensed()).toBe(DEFAULT_DRAWER_CONDENSED);
  });

  it('keeps a persisted expanded drawer', () => {
    localStorage.setItem(DRAWER_CONDENSED_STORAGE_KEY, 'false');
    expect(readStoredDrawerCondensed()).toBe(false);
  });

  it('keeps a persisted condensed drawer', () => {
    localStorage.setItem(DRAWER_CONDENSED_STORAGE_KEY, 'true');
    expect(readStoredDrawerCondensed()).toBe(true);
  });

  it('falls back to the default for a non-boolean value', () => {
    localStorage.setItem(DRAWER_CONDENSED_STORAGE_KEY, 'yes');
    expect(readStoredDrawerCondensed()).toBe(DEFAULT_DRAWER_CONDENSED);
  });
});

describe('readStoredDesktopNotifications', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults to disabled when nothing is stored', () => {
    expect(readStoredDesktopNotifications()).toBe(false);
  });

  it('reads a persisted enabled value', () => {
    localStorage.setItem(DESKTOP_NOTIFICATIONS_STORAGE_KEY, 'true');
    expect(readStoredDesktopNotifications()).toBe(true);
  });

  it('treats non-true values as disabled', () => {
    localStorage.setItem(DESKTOP_NOTIFICATIONS_STORAGE_KEY, 'yes');
    expect(readStoredDesktopNotifications()).toBe(false);
  });
});

describe('desktop notifications startup sync', () => {
  const defaultElectronAPI = window.electronAPI;

  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'electronAPI', { value: defaultElectronAPI, writable: true });
  });

  it('sends the stored preference to the main process on startup', async () => {
    const spy = vi.fn().mockResolvedValue({ enabled: true, supported: true });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, notificationsSetEnabled: spy },
      writable: true,
    });
    localStorage.setItem(DESKTOP_NOTIFICATIONS_STORAGE_KEY, 'true');

    const mod = await import('../settingsStore');
    expect(spy).toHaveBeenCalledWith(true);
    await vi.waitFor(() => expect(mod.useSettingsStore.getState().desktopNotificationsEnabled).toBe(true));
  });

  it('keeps the stored preference when the main process reports it is off', async () => {
    const spy = vi.fn().mockResolvedValue({ enabled: false, supported: true });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, notificationsSetEnabled: spy },
      writable: true,
    });
    localStorage.setItem(DESKTOP_NOTIFICATIONS_STORAGE_KEY, 'true');

    const mod = await import('../settingsStore');
    expect(spy).toHaveBeenCalledWith(true);
    await vi.waitFor(() => expect(mod.useSettingsStore.getState().desktopNotificationsEnabled).toBe(false));
  });

  it('warns when the startup sync fails', async () => {
    expectAppLog('warn', 'renderer/stores/settingsStore');
    const spy = vi.fn().mockRejectedValue(new Error('ipc down'));
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, notificationsSetEnabled: spy },
      writable: true,
    });

    await import('../settingsStore');
    await vi.waitFor(() => expect(spy).toHaveBeenCalled());
  });

  it('keeps the stored preference when the main process returns a non-boolean', async () => {
    const spy = vi.fn().mockResolvedValue({ enabled: 'yes', supported: true });
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, notificationsSetEnabled: spy },
      writable: true,
    });
    localStorage.setItem(DESKTOP_NOTIFICATIONS_STORAGE_KEY, 'false');

    const mod = await import('../settingsStore');
    await vi.waitFor(() => expect(spy).toHaveBeenCalled());
    expect(mod.useSettingsStore.getState().desktopNotificationsEnabled).toBe(false);
  });

  it('keeps the stored preference when the main process returns nothing', async () => {
    const spy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis, 'electronAPI', {
      value: { ...window.electronAPI, notificationsSetEnabled: spy },
      writable: true,
    });
    localStorage.setItem(DESKTOP_NOTIFICATIONS_STORAGE_KEY, 'true');

    const mod = await import('../settingsStore');
    await vi.waitFor(() => expect(spy).toHaveBeenCalled());
    expect(mod.useSettingsStore.getState().desktopNotificationsEnabled).toBe(true);
  });
});

describe('settings store hydration branches', () => {
  const defaultElectronAPI = window.electronAPI;

  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'electronAPI', { value: defaultElectronAPI, writable: true });
  });

  it('drops a non-string MCP token from the startup hydration', async () => {
    Object.defineProperty(globalThis, 'electronAPI', {
      value: {
        ...window.electronAPI,
        mcpGetSettings: vi.fn().mockResolvedValue({ enabled: true, port: 8765, token: 42 }),
      },
      writable: true,
    });
    const mod = await import('../settingsStore');
    await vi.waitFor(() => expect(mod.useSettingsStore.getState().mcpEnabled).toBe(true));
    expect(mod.useSettingsStore.getState().mcpToken).toBe('');
  });

  it('keeps a local MCP change when the startup hydration lands later', async () => {
    let resolveSettings: ((settings: unknown) => void) | undefined;
    Object.defineProperty(globalThis, 'electronAPI', {
      value: {
        ...window.electronAPI,
        mcpGetSettings: vi.fn(
          () =>
            new Promise((resolve) => {
              resolveSettings = resolve;
            }),
        ),
        mcpSetSettings: vi.fn().mockResolvedValue({ enabled: true, port: 8765, token: 'local-token' }),
      },
      writable: true,
    });
    const mod = await import('../settingsStore');
    mod.useSettingsStore.getState().setMcpEnabled(true);
    resolveSettings?.({ enabled: false, port: 1234, token: 'remote-token' });
    await vi.waitFor(() => expect(mod.useSettingsStore.getState().mcpToken).toBe('local-token'));
    expect(mod.useSettingsStore.getState().mcpPort).toBe(8765);
    expect(mod.useSettingsStore.getState().mcpEnabled).toBe(true);
  });
});
