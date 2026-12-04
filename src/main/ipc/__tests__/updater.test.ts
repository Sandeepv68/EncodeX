import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const {
  checkForUpdateMock,
  downloadUpdateMock,
  installUpdateMock,
  cancelDownloadMock,
  openReleaseNotesMock,
  scheduleInstallOnRestartMock,
  cancelRestartInstallMock,
  readPendingInstallMock,
} = vi.hoisted(() => ({
  checkForUpdateMock: vi.fn(),
  downloadUpdateMock: vi.fn(),
  installUpdateMock: vi.fn(),
  cancelDownloadMock: vi.fn(),
  openReleaseNotesMock: vi.fn(),
  scheduleInstallOnRestartMock: vi.fn(),
  cancelRestartInstallMock: vi.fn(),
  readPendingInstallMock: vi.fn(),
}));

const { handleSpy, ipcMainMock, winMock } = vi.hoisted(() => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>();
  const handleSpy = vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
    handlers.set(channel, handler);
  });
  const getHandler = (channel: string) => handlers.get(channel);
  const ipcMainMock = { handle: handleSpy, _getHandler: getHandler, _handlers: handlers };
  const winMock = {
    isDestroyed: vi.fn(() => false),
    webContents: { send: vi.fn() },
  };
  return { handleSpy, ipcMainMock, winMock };
});

vi.mock('electron', () => ({ ipcMain: ipcMainMock, BrowserWindow: class {} }));
vi.mock('../../updater', () => ({
  checkForUpdate: checkForUpdateMock,
  downloadUpdate: downloadUpdateMock,
  installUpdate: installUpdateMock,
  cancelDownload: cancelDownloadMock,
  openReleaseNotes: openReleaseNotesMock,
  scheduleInstallOnRestart: scheduleInstallOnRestartMock,
  cancelRestartInstall: cancelRestartInstallMock,
  readPendingInstall: readPendingInstallMock,
}));

import { IPC } from '../../../shared/ipc-channels';

describe('registerUpdaterHandlers', () => {
  let registerUpdaterHandlers: (win: never) => void;
  const storeProcess = process as NodeJS.Process & { windowsStore?: boolean };
  const originalPlatform = process.platform;

  async function freshModule(windowsStore = false) {
    vi.resetModules();
    Object.defineProperty(process, 'platform', { value: windowsStore ? 'win32' : originalPlatform, configurable: true });
    if (windowsStore) {
      storeProcess.windowsStore = true;
    } else {
      Reflect.deleteProperty(storeProcess, 'windowsStore');
    }
    const mod = await import('../updater');
    return mod.registerUpdaterHandlers;
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    winMock.isDestroyed.mockReturnValue(false);
    winMock.webContents.send.mockClear();
    ipcMainMock._handlers.clear();
    registerUpdaterHandlers = await freshModule();
  });

  afterEach(() => {
    Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
    Reflect.deleteProperty(storeProcess, 'windowsStore');
    vi.restoreAllMocks();
  });

  it('registers eight IPC handlers', () => {
    registerUpdaterHandlers(winMock as never);
    expect(handleSpy).toHaveBeenCalledTimes(8);
    const channels = Array.from(ipcMainMock._handlers.keys());
    expect(channels).toContain(IPC.CHECK_FOR_UPDATES);
    expect(channels).toContain(IPC.DOWNLOAD_UPDATE);
    expect(channels).toContain(IPC.INSTALL_UPDATE);
    expect(channels).toContain(IPC.CANCEL_DOWNLOAD);
    expect(channels).toContain(IPC.OPEN_RELEASE_NOTES);
    expect(channels).toContain(IPC.SCHEDULE_RESTART_INSTALL);
    expect(channels).toContain(IPC.CANCEL_RESTART_INSTALL);
    expect(channels).toContain(IPC.GET_PENDING_INSTALL);
  });

  describe('CHECK_FOR_UPDATES handler', () => {
    it('sends UPDATE_AVAILABLE when a newer version exists', async () => {
      registerUpdaterHandlers(winMock as never);
      const info = {
        version: '2.0.0',
        releaseNotes: 'notes',
        releaseUrl: 'https://',
        asset: { name: 'app.exe', url: 'https://', size: 100 },
      };
      checkForUpdateMock.mockResolvedValue(info);

      await ipcMainMock._getHandler(IPC.CHECK_FOR_UPDATES)!();

      expect(winMock.webContents.send).toHaveBeenCalledWith(IPC.UPDATE_AVAILABLE, info);
    });

    it('sends UPDATE_NOT_AVAILABLE when no update found', async () => {
      registerUpdaterHandlers(winMock as never);
      checkForUpdateMock.mockResolvedValue(null);

      await ipcMainMock._getHandler(IPC.CHECK_FOR_UPDATES)!();

      expect(winMock.webContents.send).toHaveBeenCalledWith(IPC.UPDATE_NOT_AVAILABLE);
    });

    it('sends UPDATE_ERROR when checkForUpdate throws', async () => {
      registerUpdaterHandlers(winMock as never);
      checkForUpdateMock.mockRejectedValue(new Error('network fail'));

      await ipcMainMock._getHandler(IPC.CHECK_FOR_UPDATES)!();

      expect(winMock.webContents.send).toHaveBeenCalledWith(IPC.UPDATE_ERROR, 'network fail');
    });

    it('does not send when window is destroyed', async () => {
      registerUpdaterHandlers(winMock as never);
      winMock.isDestroyed.mockReturnValue(true);
      checkForUpdateMock.mockResolvedValue(null);

      await ipcMainMock._getHandler(IPC.CHECK_FOR_UPDATES)!();

      expect(winMock.webContents.send).not.toHaveBeenCalled();
      winMock.isDestroyed.mockReturnValue(false);
    });
  });

  describe('DOWNLOAD_UPDATE handler', () => {
    it('downloads and sends UPDATE_DOWNLOADED', async () => {
      registerUpdaterHandlers(winMock as never);

      const info = { version: '2.0.0', releaseNotes: '', releaseUrl: 'https://', asset: { name: 'app.exe', url: 'https://', size: 100 } };
      checkForUpdateMock.mockResolvedValue(info);
      await ipcMainMock._getHandler(IPC.CHECK_FOR_UPDATES)!();
      winMock.webContents.send.mockClear();

      downloadUpdateMock.mockResolvedValue('/tmp/app.exe');
      await ipcMainMock._getHandler(IPC.DOWNLOAD_UPDATE)!();

      expect(downloadUpdateMock).toHaveBeenCalledWith(info, winMock);
      expect(winMock.webContents.send).toHaveBeenCalledWith(IPC.UPDATE_DOWNLOADED, '/tmp/app.exe');
    });

    it('sends UPDATE_ERROR when download throws', async () => {
      registerUpdaterHandlers(winMock as never);

      const info = { version: '2.0.0', releaseNotes: '', releaseUrl: 'https://', asset: { name: 'app.exe', url: 'https://', size: 100 } };
      checkForUpdateMock.mockResolvedValue(info);
      await ipcMainMock._getHandler(IPC.CHECK_FOR_UPDATES)!();
      winMock.webContents.send.mockClear();

      downloadUpdateMock.mockRejectedValue(new Error('download fail'));
      await ipcMainMock._getHandler(IPC.DOWNLOAD_UPDATE)!();

      expect(winMock.webContents.send).toHaveBeenCalledWith(IPC.UPDATE_ERROR, 'download fail');
    });

    it('does not send when window is destroyed during download', async () => {
      registerUpdaterHandlers(winMock as never);

      const info = { version: '2.0.0', releaseNotes: '', releaseUrl: 'https://', asset: { name: 'app.exe', url: 'https://', size: 100 } };
      checkForUpdateMock.mockResolvedValue(info);
      await ipcMainMock._getHandler(IPC.CHECK_FOR_UPDATES)!();
      winMock.webContents.send.mockClear();

      downloadUpdateMock.mockResolvedValue('/tmp/app.exe');
      winMock.isDestroyed.mockReturnValue(true);
      await ipcMainMock._getHandler(IPC.DOWNLOAD_UPDATE)!();

      expect(winMock.webContents.send).not.toHaveBeenCalledWith(IPC.UPDATE_DOWNLOADED, expect.anything());
      winMock.isDestroyed.mockReturnValue(false);
    });

    it('sends UPDATE_ERROR when no cached info exists', async () => {
      registerUpdaterHandlers(winMock as never);
      // Do NOT call CHECK_FOR_UPDATES first, so cachedUpdateInfo is null

      await ipcMainMock._getHandler(IPC.DOWNLOAD_UPDATE)!();

      expect(winMock.webContents.send).toHaveBeenCalledWith(IPC.UPDATE_ERROR, 'No update info available. Run check-for-updates first.');
      expect(downloadUpdateMock).not.toHaveBeenCalled();
    });
  });

  describe('INSTALL_UPDATE handler', () => {
    it('calls installUpdate with the path', async () => {
      registerUpdaterHandlers(winMock as never);
      installUpdateMock.mockResolvedValue(undefined);

      await ipcMainMock._getHandler(IPC.INSTALL_UPDATE)!({}, '/tmp/app.exe');

      expect(installUpdateMock).toHaveBeenCalledWith('/tmp/app.exe');
    });

    it('sends UPDATE_ERROR when installUpdate throws', async () => {
      registerUpdaterHandlers(winMock as never);
      installUpdateMock.mockRejectedValue(new Error('install fail'));

      await ipcMainMock._getHandler(IPC.INSTALL_UPDATE)!({}, '/tmp/app.exe');

      expect(winMock.webContents.send).toHaveBeenCalledWith(IPC.UPDATE_ERROR, 'install fail');
    });
  });

  describe('CANCEL_DOWNLOAD handler', () => {
    it('calls cancelDownload', async () => {
      registerUpdaterHandlers(winMock as never);
      await ipcMainMock._getHandler(IPC.CANCEL_DOWNLOAD)!();
      expect(cancelDownloadMock).toHaveBeenCalledOnce();
    });
  });

  describe('OPEN_RELEASE_NOTES handler', () => {
    it('calls openReleaseNotes with the url', async () => {
      registerUpdaterHandlers(winMock as never);
      openReleaseNotesMock.mockResolvedValue(undefined);
      await ipcMainMock._getHandler(IPC.OPEN_RELEASE_NOTES)!({}, 'https://github.com/releases');
      expect(openReleaseNotesMock).toHaveBeenCalledWith('https://github.com/releases');
    });

    it('logs error when openReleaseNotes throws', async () => {
      registerUpdaterHandlers(winMock as never);
      openReleaseNotesMock.mockRejectedValue(new Error('open fail'));
      await expect(ipcMainMock._getHandler(IPC.OPEN_RELEASE_NOTES)!({}, 'https://bad')).resolves.toBeUndefined();
    });
  });

  describe('SCHEDULE_RESTART_INSTALL handler', () => {
    it('persists the installer path and version', async () => {
      registerUpdaterHandlers(winMock as never);
      await ipcMainMock._getHandler(IPC.SCHEDULE_RESTART_INSTALL)!({}, '/tmp/app.exe', '2.0.0');
      expect(scheduleInstallOnRestartMock).toHaveBeenCalledWith('/tmp/app.exe', '2.0.0');
    });
  });

  describe('CANCEL_RESTART_INSTALL handler', () => {
    it('disarms the scheduled install', async () => {
      registerUpdaterHandlers(winMock as never);
      await ipcMainMock._getHandler(IPC.CANCEL_RESTART_INSTALL)!();
      expect(cancelRestartInstallMock).toHaveBeenCalledOnce();
    });
  });

  describe('GET_PENDING_INSTALL handler', () => {
    it('returns the pending install marker', async () => {
      registerUpdaterHandlers(winMock as never);
      readPendingInstallMock.mockReturnValue({ installerPath: '/tmp/app.exe', version: '2.0.0' });
      expect(ipcMainMock._getHandler(IPC.GET_PENDING_INSTALL)!()).toEqual({
        installerPath: '/tmp/app.exe',
        version: '2.0.0',
      });
    });

    it('returns null when no marker exists', async () => {
      registerUpdaterHandlers(winMock as never);
      readPendingInstallMock.mockReturnValue(null);
      expect(ipcMainMock._getHandler(IPC.GET_PENDING_INSTALL)!()).toBeNull();
    });
  });

  describe('Microsoft Store builds', () => {
    it('no-ops update IPC handlers without touching updater or window', async () => {
      registerUpdaterHandlers = await freshModule(true);
      registerUpdaterHandlers(winMock as never);

      await ipcMainMock._getHandler(IPC.CHECK_FOR_UPDATES)!();
      await ipcMainMock._getHandler(IPC.DOWNLOAD_UPDATE)!();
      await ipcMainMock._getHandler(IPC.INSTALL_UPDATE)!({}, '/tmp/app.exe');
      await ipcMainMock._getHandler(IPC.CANCEL_DOWNLOAD)!();
      await ipcMainMock._getHandler(IPC.OPEN_RELEASE_NOTES)!({}, 'https://github.com/releases');
      await ipcMainMock._getHandler(IPC.SCHEDULE_RESTART_INSTALL)!({}, '/tmp/app.exe', '2.0.0');
      await ipcMainMock._getHandler(IPC.CANCEL_RESTART_INSTALL)!();
      expect(ipcMainMock._getHandler(IPC.GET_PENDING_INSTALL)!()).toBeNull();

      expect(checkForUpdateMock).not.toHaveBeenCalled();
      expect(downloadUpdateMock).not.toHaveBeenCalled();
      expect(installUpdateMock).not.toHaveBeenCalled();
      expect(cancelDownloadMock).not.toHaveBeenCalled();
      expect(openReleaseNotesMock).not.toHaveBeenCalled();
      expect(scheduleInstallOnRestartMock).not.toHaveBeenCalled();
      expect(cancelRestartInstallMock).not.toHaveBeenCalled();
      expect(readPendingInstallMock).not.toHaveBeenCalled();
      expect(winMock.webContents.send).not.toHaveBeenCalled();
    });
  });
});
