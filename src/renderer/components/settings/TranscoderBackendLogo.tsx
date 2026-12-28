/**
 * @fileoverview Inline SVG marks for the transcoder backends.
 *
 * The backends are third-party tools, so the marks are simple, monochrome
 * glyphs drawn with `currentColor`: the FFmpeg-style double arrow for the two
 * FFmpeg cores, a terminal window for the CLI core, and a layered hexagon for
 * the BMF framework. They inherit the surrounding text colour, which keeps
 * them readable in both the light and the dark theme.
 */

import type { TranscoderBackendLogoProps } from '../types';

/**
 * The FFmpeg-style double arrow used by the API and CLI cores.
 * @returns {JSX.Element} The mark's paths.
 */
function FfmpegGlyph() {
  return (
    <>
      <path d="M2 5.5h9V2.5l5 4.5-5 4.5V8.5H2z" />
      <path d="M22 18.5h-9v-3l-5 4.5 5 4.5v-3h9z" fillOpacity={0.62} />
    </>
  );
}

/**
 * A terminal window used for the command-line core.
 * @returns {JSX.Element} The mark's paths.
 */
function FftoolGlyph() {
  return (
    <>
      <path d="M3 4.5h18a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 18V6A1.5 1.5 0 0 1 3 4.5zm.75 2.25v11.5h16.5V6.75z" />
      <path d="M5.5 9.5 10 12.5l-4.5 3v-2.2L3.8 12.5l1.7-1.2z" fillOpacity={0.62} />
      <path d="M12.5 14h6v1.75h-6z" fillOpacity={0.62} />
    </>
  );
}

/**
 * A layered hexagon used for the BMF framework.
 * @returns {JSX.Element} The mark's paths.
 */
function BmfGlyph() {
  return (
    <>
      <path d="M12 2.2 20.5 7v10L12 21.8 3.5 17V7zm0 2.6L6.3 8.3v7.4L12 19.2l5.7-3.5V8.3z" />
      <path d="M7.5 9.5h9v1.9h-9zm0 3.1h9v1.9h-9z" fillOpacity={0.62} />
    </>
  );
}

/**
 * Renders the mark of a transcoder backend.
 * @param {TranscoderBackendLogoProps} props - Component props.
 * @param {TranscoderType} props.type - Backend whose mark should be drawn.
 * @param {number} [props.size] - Square size of the mark in pixels.
 * @returns {JSX.Element} The backend mark.
 */
export default function TranscoderBackendLogo({ type, size = 24 }: TranscoderBackendLogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      data-testid={`backend-logo-${type}`}
    >
      {type === 'FFMPEG' && <FfmpegGlyph />}
      {type === 'FFTOOL' && <FftoolGlyph />}
      {type === 'BMF' && <BmfGlyph />}
    </svg>
  );
}
