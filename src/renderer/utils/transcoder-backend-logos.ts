/**
 * @fileoverview Asset resolution for the transcoder backend logos.
 *
 * Bundles the brand marks from `assets/backend_providers/` and exposes a
 * resolver that maps a backend type to the logo the Settings backend tiles
 * should render. Both FFmpeg cores (the API and the CLI) share the FFmpeg
 * mark; the BMF framework has its own.
 */

import type { TranscoderType } from '../../shared/types';
import bmfLogo from '../../../assets/backend_providers/bmf.png';
import ffmpegLogo from '../../../assets/backend_providers/ffmpeg.svg';

/**
 * Resolves the brand logo URL for a transcoder backend.
 * @param {TranscoderType} type - The backend to resolve a logo for.
 * @returns {string} The bundled logo URL.
 */
export function transcoderBackendLogo(type: TranscoderType): string {
  if (type === 'BMF') return bmfLogo;
  return ffmpegLogo;
}
