/**
 * @fileoverview Global output-folder persistence for the Electron main process.
 *
 * The setting is stored in a small JSON file under `userData`, so it is owned by
 * the main process and is available to every job planner (GUI, queue and MCP)
 * before any renderer window exists. An empty stored folder means "follow the
 * platform Videos folder", resolved via Electron's `app.getPath('videos')`.
 */

import * as fs from 'fs';
import * as path from 'path';
import { Logger } from '../shared/logger';
import { coerceOsString } from '../shared/validation';
import { LOG_FAILED_TO_PERSIST_OUTPUT_FOLDER, LOG_FAILED_TO_READ_STORED_OUTPUT_FOLDER } from '../shared/log-constants';

/** Per-module logger for the global output folder. @const {Logger} */
const log = new Logger('main/output-folder');

/** Name of the global output-folder document inside userData. @const {string} */
export const OUTPUT_FOLDER_FILENAME = 'output-folder.json';

/**
 * Resolves the absolute path of the global output-folder document.
 * @param {string} userDataDir - Electron `app.getPath('userData')` value.
 * @returns {string} Absolute file path.
 */
export function outputFolderFilePath(userDataDir: string): string {
  return path.join(userDataDir, OUTPUT_FOLDER_FILENAME);
}

/**
 * Narrows an untrusted value to a usable global output folder.
 * @param {unknown} value - Candidate folder from IPC or persisted JSON.
 * @returns {string} The trimmed folder, or '' when unset/invalid.
 */
export function sanitizeOutputFolder(value: unknown): string {
  const candidate = coerceOsString(value);
  return candidate === null ? '' : candidate.trim();
}

/**
 * Reads the user-configured global output folder.
 *
 * Missing, corrupt or hostile files yield '' (meaning "use the OS default"), so
 * a bad settings file can never break startup or job planning.
 * @param {string} userDataDir - Electron `app.getPath('userData')` value.
 * @returns {string} The configured folder, or '' when unset.
 */
export function readStoredOutputFolder(userDataDir: string): string {
  try {
    const filePath = outputFolderFilePath(userDataDir);
    if (!fs.existsSync(filePath)) return '';
    const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw) as { folder?: unknown };
    return sanitizeOutputFolder(parsed.folder);
  } catch (err) {
    log.warn(LOG_FAILED_TO_READ_STORED_OUTPUT_FOLDER, err);
    return '';
  }
}

/**
 * Persists the global output folder. Failures are logged and swallowed; the
 * caller still receives the sanitized folder so the UI can update optimistically.
 * @param {string} userDataDir - Electron `app.getPath('userData')` value.
 * @param {unknown} folder - The folder to store ('' restores the OS default).
 * @returns {string} The sanitized folder that was stored.
 */
/**
 * Creates an output directory on demand. Folder resolution and startup
 * hydration stay read-only; this is called only when a folder is saved or a job
 * is about to run.
 * @param {string} folder - Directory to create when non-empty.
 * @returns {void}
 */
export function ensureOutputFolder(folder: string): void {
  if (!folder.trim()) return;
  try {
    fs.mkdirSync(folder, { recursive: true });
  } catch (err) {
    log.warn(LOG_FAILED_TO_PERSIST_OUTPUT_FOLDER, err);
  }
}

export function writeStoredOutputFolder(userDataDir: string, folder: unknown): string {
  const sanitized = sanitizeOutputFolder(folder);
  try {
    fs.mkdirSync(userDataDir, { recursive: true });
    fs.writeFileSync(outputFolderFilePath(userDataDir), JSON.stringify({ folder: sanitized }, null, 2), 'utf-8');
  } catch (err) {
    log.warn(LOG_FAILED_TO_PERSIST_OUTPUT_FOLDER, err);
  }
  return sanitized;
}

/**
 * Resolves the effective global output folder: the user's choice when set,
 * otherwise the platform Videos folder supplied by Electron.
 * @param {string} userDataDir - Electron `app.getPath('userData')` value.
 * @param {string} defaultFolder - Electron `app.getPath('videos')` value.
 * @returns {string} The folder every operation should use by default.
 */
export function resolveOutputFolder(userDataDir: string, defaultFolder: string): string {
  const defaultOutput = path.join(defaultFolder, 'EncodeX');
  return readStoredOutputFolder(userDataDir) || sanitizeOutputFolder(defaultOutput);
}
