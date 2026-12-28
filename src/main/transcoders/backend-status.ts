/**
 * @fileoverview Reports where each transcoder backend's executables live.
 *
 * EncodeX ships the FFmpeg binaries with the app, but it also supports a
 * system-wide FFmpeg installation and the third-party BMF framework, which is
 * never bundled and has to come from the system PATH. This module resolves
 * those locations so the Settings UI can show, per backend, whether it is
 * usable and exactly which file it would run.
 */

import { Logger } from '../../shared/logger';
import { TRANSCODER_COMMANDS } from '../../shared/transcoder-constants';
import { resolveBundledFfmpeg, resolveBundledFfprobe } from '../media-binaries';
import { resolveOnPath } from './path-lookup';
import type { BackendBinary, TranscoderBackendStatus } from '../../shared/types';

const log = new Logger('main/transcoders/backend-status');

/**
 * Locates one executable, preferring the copy bundled with the app and
 * falling back to a PATH lookup.
 * @param {string} command - Executable name (e.g. `'ffmpeg'`).
 * @param {string | null} bundled - Absolute path of the bundled copy, or null.
 * @returns {BackendBinary} The resolved location of the executable.
 */
function locate(command: string, bundled: string | null): BackendBinary {
  if (bundled) return { command, path: bundled, source: 'bundled' };
  const onPath = resolveOnPath(command);
  if (onPath) return { command, path: onPath, source: 'path' };
  return { command, path: null, source: 'missing' };
}

/**
 * Builds the status entry for a backend from the executables it needs.
 * @param {TranscoderType} type - Backend identifier.
 * @param {BackendBinary[]} binaries - The executables the backend needs.
 * @returns {TranscoderBackendStatus} Availability plus the resolved locations.
 */
function buildStatus(type: TranscoderBackendStatus['type'], binaries: BackendBinary[]): TranscoderBackendStatus {
  const missing = binaries.filter((binary) => binary.source === 'missing').map((binary) => binary.command);
  return { type, available: missing.length === 0, binaries, missing };
}

/**
 * Resolves the availability and on-disk location of every transcoder backend.
 *
 * The FFmpeg-backed cores (`FFMPEG` and `FFTOOL`) share the same ffmpeg and
 * ffprobe binaries: the copy bundled with the app when it exists, otherwise
 * whatever the system PATH resolves. The BMF framework is never bundled, so
 * `bmf_ffmpeg` and `bmf_ffprobe` are looked up on the PATH only.
 * @returns {TranscoderBackendStatus[]} One status entry per backend.
 */
export function getTranscoderBackendStatuses(): TranscoderBackendStatus[] {
  const ffmpeg = locate(TRANSCODER_COMMANDS.FFMPEG, resolveBundledFfmpeg());
  const ffprobe = locate(TRANSCODER_COMMANDS.FFPROBE, resolveBundledFfprobe());
  const bmfFfmpeg = locate(TRANSCODER_COMMANDS.BMF_FFMPEG, null);
  const bmfFfprobe = locate(TRANSCODER_COMMANDS.BMF_FFPROBE, null);

  const statuses: TranscoderBackendStatus[] = [
    buildStatus('FFMPEG', [ffmpeg, ffprobe]),
    buildStatus('FFTOOL', [ffmpeg, ffprobe]),
    buildStatus('BMF', [bmfFfmpeg, bmfFfprobe]),
  ];

  log.debug('Transcoder backend statuses:', statuses.map((status) => `${status.type}=${status.available ? 'ok' : 'missing'}`).join(', '));
  return statuses;
}
