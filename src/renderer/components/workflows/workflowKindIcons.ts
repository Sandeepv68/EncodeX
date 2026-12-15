/**
 * @fileoverview Node-kind glyphs for the Workflows library and canvas.
 *
 * Every node kind that mirrors a feature of the app reuses the very icon the
 * navigation drawer shows for that page, so a node and its page counterpart
 * are recognised by the same glyph:
 *
 *  - input          -> file import glyph (no page counterpart)
 *  - transcode      -> faRightLeft   (the Convert page)
 *  - extractAudio   -> faMusic       (the Audio page)
 *  - cut            -> faScissors    (the Cut page)
 *  - compressImage  -> faImage       (the Image page)
 *  - remux          -> faLayerGroup  (the Remux page)
 *  - demux          -> faFileExport  (the Demux page)
 *  - output         -> faUpload      (the file the pipeline writes)
 */

import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faFileExport,
  faFileImport,
  faImage,
  faLayerGroup,
  faMusic,
  faRightLeft,
  faScissors,
  faUpload,
} from '@fortawesome/free-solid-svg-icons';
import type { WorkflowNodeKind } from '../../../shared/workflows/types';

/** Glyph shown next to each node kind in the Workflows library. */
export const WORKFLOW_KIND_ICON: Record<WorkflowNodeKind, IconDefinition> = {
  input: faFileImport,
  transcode: faRightLeft,
  extractAudio: faMusic,
  cut: faScissors,
  remux: faLayerGroup,
  demux: faFileExport,
  compressImage: faImage,
  output: faUpload,
};
