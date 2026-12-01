/**
 * @fileoverview Shared output-path helpers for renderer jobs and operations.
 *
 * Every operation derives its initial output from the global output folder
 * configured in Settings; a per-job override always wins because callers only
 * use these helpers to suggest a fresh output. When the global setting is not
 * hydrated yet (or has been cleared without an OS fallback), the source file's
 * directory remains the historical fallback.
 */

import { useSettingsStore } from '../stores/settingsStore';
import { dirname, joinPath, stem } from './path-utils';

/**
 * Reads the configured global output folder.
 * @returns {string} The trimmed folder, or '' when it has not been resolved.
 */
export function effectiveOutputFolder(): string {
  return useSettingsStore.getState().outputFolder.trim();
}

/**
 * Resolves the folder a new output should be written into.
 * @param {string} input - Absolute path of the source file.
 * @returns {string} The global output folder, or the source directory.
 */
export function outputFolderForInput(input: string): string {
  return effectiveOutputFolder() || dirname(input);
}

/**
 * Builds an output file name from a source file, a suffix and an extension.
 * @param {string} input - Absolute path of the source file.
 * @param {string} extension - Output extension, with or without a leading dot.
 * @param {string} [suffix] - Text inserted after the source stem.
 * @returns {string} The file name only (no directory).
 */
export function outputFileNameForInput(input: string, extension: string, suffix = ''): string {
  const ext = extension.replace(/^\./, '');
  return `${stem(input)}${suffix}${ext ? `.${ext}` : ''}`;
}

/**
 * Builds a default output path inside the global output folder.
 * @param {string} input - Absolute path of the source file.
 * @param {string} extension - Output extension, with or without a leading dot.
 * @param {string} [suffix] - Text inserted after the source stem.
 * @returns {string} The suggested output path.
 */
export function defaultOutputPath(input: string, extension: string, suffix = ''): string {
  return joinPath(outputFolderForInput(input), outputFileNameForInput(input, extension, suffix));
}

/**
 * Builds a default output path alongside a source file with only its extension
 * replaced. Used by remux-style operations that keep the source base name.
 * @param {string} input - Absolute path of the source file.
 * @param {string} extension - Output extension, with or without a leading dot.
 * @returns {string} The suggested output path.
 */
export function defaultOutputPathWithExtension(input: string, extension: string): string {
  return defaultOutputPath(input, extension);
}

/**
 * Resolves an output directory for operations that write several files (demux,
 * batch). The global folder wins; the source directory is the fallback.
 * @param {string} input - Absolute path of the source file.
 * @returns {string} The resolved directory.
 */
export function defaultOutputDir(input: string): string {
  return outputFolderForInput(input);
}
