/**
 * @fileoverview Types for selection-aware node palette filtering.
 */

import type { WorkflowMediaKind } from './types';

/**
 * Describes the media streams and single-file continuity carried into or out
 * of a workflow step as the runner chains `currentInput` from one step's output
 * to the next step's input.
 */
export interface WorkflowFlowState {
  /** Broad media category of the file produced at this point in the chain. */
  mediaKind: WorkflowMediaKind;
  /** Whether a playable (non-cover-art) video stream is present or expected. */
  hasVideo: boolean;
  /** Whether an audio stream is present or expected. */
  hasAudio: boolean;
  /** Whether a subtitle stream is present or expected. */
  hasSubtitle: boolean;
  /** True when the step does not produce a single intermediate file for downstream steps. */
  chainBroken: boolean;
}
