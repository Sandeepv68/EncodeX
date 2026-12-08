/**
 * @fileoverview Typed event bus for workflow run status and progress.
 */

import { EventEmitter } from 'events';
import type { WorkflowProgressEvent } from '../../shared/workflows/types';
import type { WorkflowBusEvent, WorkflowEventKind } from './types';

/**
 * Emits workflow events on kind-specific channels and on a generic `event`
 * channel so IPC forwarding can subscribe once.
 */
export class WorkflowEventBus extends EventEmitter {
  emitStatus(payload: WorkflowProgressEvent): void {
    this.emitKind('status', payload);
  }

  emitProgress(payload: WorkflowProgressEvent): void {
    this.emitKind('progress', payload);
  }

  emitEvent(payload: WorkflowProgressEvent): void {
    this.emitKind('event', payload);
  }

  private emitKind(kind: WorkflowEventKind, payload: WorkflowProgressEvent): void {
    this.emit(kind, payload);
    this.emit('event', { kind, payload } satisfies WorkflowBusEvent);
  }
}
