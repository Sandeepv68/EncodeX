import type { WorkflowMediaKind } from '../../shared/workflows/types';

/** Outcome of a media-kind probe. */
export type WorkflowMediaProbeResult =
  | { status: 'ok'; kind: WorkflowMediaKind }
  | { status: 'unavailable' }
  | { status: 'failed'; error: unknown };
