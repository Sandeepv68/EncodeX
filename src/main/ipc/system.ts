/**
 * @fileoverview IPC handlers for OS integration utilities.
 * Registers the REVEAL_FILE channel (queue-reveal), which reveals a file in
 * the operating system's default file manager via Electron's shell module,
 * the SET_LAUNCH_AT_LOGIN channel, which adds or removes the app from the
 * OS login items via Electron's app.setLoginItemSettings, and the
 * OUTPUT_FOLDER_* channels, which read and persist the global output folder.
 */

import { app, ipcMain, shell, BrowserWindow } from 'electron';
import * as path from 'path';
import { Logger } from '../../shared/logger';
import { IPC } from '../../shared/ipc-channels';
import {
  LOG_IPC_OUTPUT_FOLDER_DEFAULT,
  LOG_IPC_OUTPUT_FOLDER_GET,
  LOG_IPC_OUTPUT_FOLDER_SET,
  LOG_IPC_REVEAL_FILE,
  LOG_IPC_SET_LAUNCH_AT_LOGIN,
} from '../../shared/log-constants';
import { coerceOsString } from '../../shared/validation';
import { ensureOutputFolder, resolveOutputFolder, writeStoredOutputFolder } from '../output-folder';

const log = new Logger('main/ipc/system');

/**
 * Registers the OS integration IPC handlers for the given window.
 *
 * @param {BrowserWindow} win - The BrowserWindow associated with the renderer.
 *   Unused directly; retained for API symmetry with the other registration
 *   modules.
 * @returns {void} Nothing is returned.
 */
export function registerSystemHandlers(win: BrowserWindow): void {
  /**
   * Handles the IPC.REVEAL_FILE channel (queue-reveal).
   * Opens the OS file manager and selects the given path. The path is expected
   * to exist; revealing a non-existent file falls back to opening its parent
   * directory in most operating systems.
   *
   * @param {string} filePath - Absolute path of the file (or folder) to reveal.
   * @returns {Promise<void>} Resolves after the reveal request is issued.
   */
  ipcMain.handle(IPC.REVEAL_FILE, async (_event, filePath: string) => {
    // The renderer contract says `string`, but the value crossed a process boundary from code this
    // process does not control. Forwarding a non-string to `shell.showItemInFolder` rejects the
    // renderer's promise with a raw `TypeError: Argument must be a string` rather than a
    // formatted AppError, so the payload is narrowed first and a bad one is simply ignored.
    const target = coerceOsString(filePath);
    if (target === null) {
      log.warn(LOG_IPC_REVEAL_FILE, 'ignored a reveal request whose path was not a usable string');
      return;
    }
    log.debug(LOG_IPC_REVEAL_FILE, target);
    shell.showItemInFolder(target);
  });

  /**
   * Handles the IPC.SET_LAUNCH_AT_LOGIN channel (set-launch-at-login).
   * Adds or removes the app from the OS login items (Windows registry Run key
   * or macOS login items). Linux does not support login items, so the request
   * is ignored there. The flag is coerced via Boolean() so any truthy/falsy
   * payload is accepted.
   *
   * @param {boolean} enabled - Desired launch-at-login state.
   * @returns {void} Nothing is returned.
   */
  ipcMain.on(IPC.SET_LAUNCH_AT_LOGIN, (_event, enabled: boolean) => {
    log.debug(LOG_IPC_SET_LAUNCH_AT_LOGIN, { enabled });
    if (process.platform === 'linux') return;
    app.setLoginItemSettings({ openAtLogin: Boolean(enabled) });
  });

  /** Reports the effective global output folder (user choice or OS default). */
  ipcMain.handle(IPC.OUTPUT_FOLDER_GET, async () => {
    log.debug(LOG_IPC_OUTPUT_FOLDER_GET);
    return resolveOutputFolder(app.getPath('userData'), app.getPath('videos'));
  });

  /** Reports the OS-specific default folder without applying the user override. */
  ipcMain.handle(IPC.OUTPUT_FOLDER_DEFAULT, async () => {
    log.debug(LOG_IPC_OUTPUT_FOLDER_DEFAULT);
    return path.join(app.getPath('videos'), 'EncodeX');
  });

  /** Persists a new global output folder; '' restores the OS default. */
  ipcMain.handle(IPC.OUTPUT_FOLDER_SET, async (_event, folder: unknown) => {
    log.debug(LOG_IPC_OUTPUT_FOLDER_SET, folder);
    const userDataDir = app.getPath('userData');
    const stored = writeStoredOutputFolder(userDataDir, folder);
    ensureOutputFolder(stored || resolveOutputFolder(userDataDir, app.getPath('videos')));
    return stored;
  });
}
