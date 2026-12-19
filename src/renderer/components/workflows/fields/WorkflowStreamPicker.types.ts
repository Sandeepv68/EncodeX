/**
 * @fileoverview Types for the workflow stream picker.
 */

import type { MediaStreamInfo } from '../../../../shared/types';

/**
 * A probed source stream paired with the `-map` spec that selects it.
 */
export interface WorkflowStreamRow {
  /** The probed source stream. */
  stream: MediaStreamInfo;
  /** The `-map` spec that selects this stream from the primary input. */
  spec: string;
}

/**
 * Props of the workflow stream picker.
 */
export interface WorkflowStreamPickerProps {
  /** The `-map` specs currently stored on the node. */
  value: string[] | undefined;
  /** Called with the new `-map` specs when the selection changes. */
  onChange: (specs: string[]) => void;
  /** Label of the picker section. */
  label: string;
  /** Hint text shown under the picker label. */
  hint: string;
  /** Id of the raw `-map` text field, used when no file can be probed. */
  fieldId: string;
}
