/**
 * @fileoverview Hook exposing the Workflows editor store and its actions.
 *
 * Graph editing, validation, and library persistence are centralised here so
 * the page and its child components share one UI-safe action surface. The
 * wrappers turn failed bridge calls into error toasts and return the same safe
 * values as the store. Native run progress is relayed into the run state.
 */

import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { activeWorkflowRuns, useWorkflowStore } from '../stores/workflowStore';
import { useErrorStore } from '../stores/errorStore';
import { notify } from '../utils/notify';
import { bridgePromise } from '../utils/bridge-call';
import { openFileDialog } from '../utils/fileDialog';
import { probeWorkflowMediaKind } from '../utils/workflow-media-kind';
import { WORKFLOW_BACKENDS } from '../../shared/workflows/defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../shared/workflows/types';
import type { WorkflowProgressEvent, WorkflowRuntime, WorkflowStartRequest } from '../../shared/workflows/types';
import { validateWorkflow } from '../../shared/workflows/validate';
import { outputNodeData } from '../../shared/workflows/output';
import type { UseWorkflowsResult } from './useWorkflows.types';

const MAX_PENDING_RUN_EVENTS = 64;
const MAX_PENDING_RUN_IDS = 16;

/** Hook used by the Workflows page and its child components. */
export function useWorkflows(): UseWorkflowsResult {
  const store = useWorkflowStore();
  const { t } = useTranslation();
  const recordError = useErrorStore((state) => state.recordError);
  const pendingRunEvents = useRef<Map<string, WorkflowProgressEvent[]>>(new Map());

  const flushPendingRunEvents = useCallback((runId: string) => {
    const queued = pendingRunEvents.current.get(runId);
    if (!queued) return;
    pendingRunEvents.current.delete(runId);
    for (const event of queued) useWorkflowStore.getState().updateRun(event);
  }, []);

  const applyRunEvent = useCallback((event: WorkflowProgressEvent) => {
    const state = useWorkflowStore.getState();
    if (!state.runs[event.runId]) {
      if (!pendingRunEvents.current.has(event.runId)) {
        while (pendingRunEvents.current.size >= MAX_PENDING_RUN_IDS) {
          const oldest = pendingRunEvents.current.keys().next().value;
          if (oldest === undefined) break;
          pendingRunEvents.current.delete(oldest);
        }
      }
      const queued = pendingRunEvents.current.get(event.runId) ?? [];
      if (queued.length < MAX_PENDING_RUN_EVENTS) {
        queued.push(event);
        pendingRunEvents.current.set(event.runId, queued);
      }
      return;
    }
    state.updateRun(event);
  }, []);

  const startRun = useCallback(
    (runId: string, workflowId?: string, workflowName?: string) => {
      useWorkflowStore.getState().startRun(runId, workflowId, workflowName);
      flushPendingRunEvents(runId);
    },
    [flushPendingRunEvents],
  );

  useEffect(() => {
    const handle = (event: WorkflowProgressEvent) => applyRunEvent(event);
    const subscribe = (method?: (cb: (event: WorkflowProgressEvent) => void) => () => void) => {
      try {
        return method?.(handle);
      } catch {
        return undefined;
      }
    };
    const api = window.electronAPI;
    const unsubscribeStatus = subscribe(api?.onWorkflowStatus);
    const unsubscribeProgress = subscribe(api?.onWorkflowProgress);
    const unsubscribeEvent = subscribe(api?.onWorkflowEvent);
    const unsubscribeStore = useWorkflowStore.subscribe((state) => {
      for (const runId of [...pendingRunEvents.current.keys()]) {
        if (state.runs[runId]) flushPendingRunEvents(runId);
      }
    });
    return () => {
      unsubscribeStatus?.();
      unsubscribeProgress?.();
      unsubscribeEvent?.();
      unsubscribeStore();
    };
  }, [applyRunEvent, flushPendingRunEvents]);

  const initialize = useCallback(async () => {
    const definitions = await useWorkflowStore.getState().initialize();
    try {
      const status = await window.electronAPI?.getBmfStatus?.();
      if (status) useWorkflowStore.getState().setBackendStatus('BMF', status.available);
    } catch {
      useWorkflowStore.getState().setBackendStatus('BMF', false);
    }
    return definitions;
  }, []);

  const save = useCallback(async () => {
    const saved = await useWorkflowStore.getState().saveWorkflow();
    if (saved) notify.success('workflows.saveSuccess');
    else notify.error('workflows.saveFailed');
    return saved;
  }, []);

  const saveAs = useCallback(async (name: string) => {
    const saved = await useWorkflowStore.getState().saveWorkflowAs(name);
    if (saved) notify.success('workflows.saveAsSuccess', { values: { name: saved.name } });
    else notify.error('workflows.saveAsFailed');
    return saved;
  }, []);

  const load = useCallback(async (id: string) => {
    const loaded = await useWorkflowStore.getState().loadWorkflow(id);
    if (loaded) notify.info('workflows.loadSuccess', { values: { name: loaded.name } });
    else notify.error('workflows.loadFailed');
    return loaded;
  }, []);

  const remove = useCallback(async (id: string) => {
    const deleted = await useWorkflowStore.getState().deleteWorkflow(id);
    if (deleted) notify.success('workflows.deleteSuccess');
    else notify.error('workflows.deleteFailed');
    return deleted;
  }, []);

  const duplicate = useCallback(async (id: string) => {
    const duplicated = await useWorkflowStore.getState().duplicateWorkflow(id);
    if (duplicated) notify.success('workflows.duplicateSuccess', { values: { name: duplicated.name } });
    else notify.error('workflows.duplicateFailed');
    return duplicated;
  }, []);

  const importDefinition = useCallback(async () => {
    const imported = await useWorkflowStore.getState().importWorkflow();
    if (imported) notify.success('workflows.importSuccess', { values: { name: imported.name } });
    else notify.error('workflows.importFailed');
    return imported;
  }, []);

  const exportDefinition = useCallback(async (id: string) => {
    const path = await useWorkflowStore.getState().exportWorkflow(id);
    if (path) notify.success('workflows.exportSuccess');
    else notify.error('workflows.exportFailed');
    return path;
  }, []);

  const probeInput = useCallback(
    async (pathOverride?: string) => {
      const current = useWorkflowStore.getState();
      const input = current.activeDefinition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
      const path = pathOverride ?? current.runtimeInputPath ?? (input?.data.kind === WORKFLOW_KIND.INPUT ? input.data.path : undefined);
      if (!path) {
        current.setDetectedMediaKind(null);
        notify.warning('workflows.probeNoInput');
        return null;
      }
      const probe = await probeWorkflowMediaKind(path);
      if (probe.status === 'unavailable') {
        useWorkflowStore.getState().setDetectedMediaKind(null);
        notify.error('workflows.probeUnavailable');
        return null;
      }
      if (probe.status === 'failed') {
        useWorkflowStore.getState().setDetectedMediaKind(null);
        notify.error('workflows.probeFailed');
        recordError(probe.error);
        return null;
      }
      useWorkflowStore.getState().setDetectedMediaKind(probe.kind);
      notify.success('workflows.inputProbed');
      return probe.kind;
    },
    [recordError],
  );

  /**
   * Points an input node at a file chosen in the native dialog and fills in
   * the media kind of that file, so the node never keeps the kind of the file
   * it used to point at.
   */
  const applyInputPath = useCallback(
    async (nodeId: string, path: string) => {
      useWorkflowStore.getState().updateNode(nodeId, { data: { kind: WORKFLOW_KIND.INPUT, path } });
      const probe = await probeWorkflowMediaKind(path);
      if (probe.status === 'unavailable') {
        notify.error('workflows.probeUnavailable');
        return null;
      }
      if (probe.status === 'failed') {
        notify.error('workflows.probeFailed');
        recordError(probe.error);
        return null;
      }
      useWorkflowStore.getState().updateNode(nodeId, { data: { kind: WORKFLOW_KIND.INPUT, path, mediaKind: probe.kind } });
      useWorkflowStore.getState().setDetectedMediaKind(probe.kind);
      notify.success('workflows.inputProbed');
      return probe.kind;
    },
    [recordError],
  );

  const browseInput = useCallback(
    async (nodeId: string) => {
      const path = await openFileDialog();
      if (!path) return null;
      return applyInputPath(nodeId, path);
    },
    [applyInputPath],
  );

  /**
   * Points an output node at the destination picked in the native save dialog
   * and fills in the extension of that file.
   */
  const browseOutput = useCallback(
    async (nodeId: string) => {
      const invoke = window.electronAPI?.selectOutput;
      if (!invoke) return null;
      let path: string | null = null;
      try {
        path = await bridgePromise(() => invoke());
      } catch (err) {
        recordError(err);
        return null;
      }
      if (!path) return null;
      const node = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((item) => item.id === nodeId);
      const extension = node?.data.kind === WORKFLOW_KIND.OUTPUT ? node.data.extension : undefined;
      useWorkflowStore.getState().updateNode(nodeId, { data: outputNodeData(path, extension) });
      return path;
    },
    [recordError],
  );

  const selectInput = useCallback(async () => {
    const path = await openFileDialog();
    if (!path) return;
    const current = useWorkflowStore.getState();
    current.setRuntimeInputPath(null);
    current.setDetectedMediaKind(null);
    const input = current.activeDefinition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
    if (!input) return;
    await applyInputPath(input.id, path);
  }, [applyInputPath]);

  const selectRuntimeInput = useCallback(async () => {
    const path = await openFileDialog();
    if (!path) return null;
    useWorkflowStore.getState().setRuntimeInputPath(path);
    return probeInput(path);
  }, [probeInput]);

  const run = useCallback(
    async (override: Partial<WorkflowRuntime> = {}) => {
      const current = useWorkflowStore.getState();
      const definition = current.activeDefinition;
      if (!definition) {
        notify.warning('workflows.runNoDefinition');
        return null;
      }
      const input = definition.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
      const output = definition.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.OUTPUT);
      const nodeMediaKind = input?.data.kind === WORKFLOW_KIND.INPUT ? input.data.mediaKind : undefined;
      const runtime: WorkflowRuntime = {
        inputPath: current.runtimeInputPath ?? (input?.data.kind === WORKFLOW_KIND.INPUT ? input.data.path : undefined),
        outputPath: output?.data.kind === WORKFLOW_KIND.OUTPUT ? output.data.path : undefined,
        mediaKind: current.detectedMediaKind ?? (nodeMediaKind && nodeMediaKind !== 'unknown' ? nodeMediaKind : undefined),
        availableBackends: WORKFLOW_BACKENDS.filter((backend) => current.backendStatus[backend]),
        ...override,
      };
      const issues = validateWorkflow(definition, runtime);
      useWorkflowStore.setState({ validationIssues: issues });
      if (issues.length > 0) {
        notify.warning('workflows.validationFailed', { values: { count: issues.length } });
        return null;
      }
      const invoke = window.electronAPI?.workflowStart;
      if (!invoke) {
        const message = t('workflows.runUnavailable');
        notify.error('workflows.runUnavailable');
        recordError(new Error(message));
        return null;
      }
      const request: WorkflowStartRequest = { definition, runtime };
      try {
        const runId = await bridgePromise(() => invoke(request));
        if (typeof runId !== 'string' || runId.length === 0) {
          throw new Error(t('workflows.runFailed'));
        }
        startRun(runId, definition.id, definition.name);
        notify.info('workflows.runQueued');
        return runId;
      } catch (err) {
        notify.error('workflows.runFailed');
        recordError(err);
        return null;
      }
    },
    [recordError, startRun, t],
  );

  const rerun = useCallback(() => run(), [run]);

  const cancel = useCallback(
    async (runId: string) => {
      const invoke = window.electronAPI?.workflowCancel;
      if (!invoke) {
        const message = t('workflows.cancelUnavailable');
        notify.error('workflows.cancelUnavailable');
        recordError(new Error(message));
        return false;
      }
      try {
        const cancelled = await bridgePromise(() => invoke(runId));
        if (cancelled !== true) {
          notify.error('workflows.cancelFailed');
          return false;
        }
        const current = useWorkflowStore.getState();
        const event: WorkflowProgressEvent = {
          runId,
          workflowId: current.activeDefinition?.id ?? '',
          nodeId: '',
          status: WORKFLOW_RUN_STATUS.CANCELLED,
          message: t('workflows.runCancelled'),
        };
        current.updateRun(event);
        notify.info('workflows.runCancelled');
        return true;
      } catch (err) {
        notify.error('workflows.cancelFailed');
        recordError(err);
        return false;
      }
    },
    [recordError, t],
  );

  /**
   * Cancels every run that is queued or running.
   *
   * Several runs can be alive at once (a rerun starts a second run while the
   * first is still going), so the toolbar's "cancel run" has to stop all of
   * them - cancelling only the newest would leave the other one encoding to
   * completion.
   */
  const cancelActiveRuns = useCallback(async () => {
    const runs = activeWorkflowRuns(useWorkflowStore.getState());
    if (runs.length === 0) return false;
    const results = await Promise.all(runs.map((run) => cancel(run.runId)));
    return results.some(Boolean);
  }, [cancel]);

  return {
    ...store,
    initialize,
    saveWorkflow: save,
    saveWorkflowAs: saveAs,
    loadWorkflow: load,
    deleteWorkflow: remove,
    duplicateWorkflow: duplicate,
    importWorkflow: importDefinition,
    exportWorkflow: exportDefinition,
    selectInput,
    browseInput,
    browseOutput,
    selectRuntimeInput,
    probeInput,
    startRun,
    run,
    rerun,
    cancel,
    cancelActiveRuns,
  };
}
