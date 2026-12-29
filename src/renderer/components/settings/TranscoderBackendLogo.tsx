/**
 * @fileoverview Brand marks for the transcoder backends.
 *
 * The backends are third-party tools, so the marks come from the bundled
 * assets in `assets/backend_providers/`: the FFmpeg logo (shared by the API
 * and CLI cores) and the BMF framework logo. Both carry their own colours, so
 * they are rendered as-is in either theme.
 */

import { styled } from '@mui/material/styles';
import type { TranscoderBackendLogoProps } from '../types';
import { transcoderBackendLogo } from '../../utils/transcoder-backend-logos';

/**
 * The mark itself. `object-fit: contain` keeps the aspect ratio of the source
 * assets intact inside the square slot.
 */
const BackendMark = styled('img')({
  display: 'block',
  objectFit: 'contain',
});

/**
 * Renders the mark of a transcoder backend.
 * @param {TranscoderBackendLogoProps} props - Component props.
 * @param {TranscoderType} props.type - Backend whose mark should be drawn.
 * @param {number} [props.size] - Square size of the mark in pixels.
 * @returns {JSX.Element} The backend mark.
 */
export default function TranscoderBackendLogo({ type, size = 24 }: TranscoderBackendLogoProps) {
  return (
    <BackendMark
      src={transcoderBackendLogo(type)}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      data-testid={`backend-logo-${type}`}
    />
  );
}
