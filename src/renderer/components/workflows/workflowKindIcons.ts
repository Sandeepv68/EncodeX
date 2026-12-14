/**
 * @fileoverview FontAwesome glyphs used by the Workflows node and stage rows.
 */

import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faArrowsRotate,
  faBoxArchive,
  faCompress,
  faFileExport,
  faFileImport,
  faLayerGroup,
  faMusic,
  faScissors,
  faSitemap,
} from '@fortawesome/free-solid-svg-icons';
import type { WorkflowNodeKind } from '../../../shared/workflows/types';

/** Glyph shown next to each node kind in the Workflows library. */
export const WORKFLOW_KIND_ICON: Record<WorkflowNodeKind, IconDefinition> = {
  input: faFileImport,
  stage: faLayerGroup,
  transcode: faArrowsRotate,
  extractAudio: faMusic,
  cut: faScissors,
  remux: faBoxArchive,
  demux: faSitemap,
  compressImage: faCompress,
  output: faFileExport,
};
