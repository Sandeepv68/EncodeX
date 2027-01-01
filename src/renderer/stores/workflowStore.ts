/**
 * @fileoverview Zustand store for the Workflows graph editor.
 *
 * Definitions, selection, validation results, and local run state live in
 * memory; library persistence is routed through the preload bridge when it is
 * available and falls back to the in-memory library otherwise.
 */

import { create } from 'zustand';
import { Logger } from '../../shared/logger';
import { bridgePromise } from '../utils/bridge-call';
import type { WorkflowBridge, WorkflowState } from './types';
import {
  WORKFLOW_BACKENDS,
  DEFAULT_WORKFLOW_NAME,
  createWorkflowDefinition,
  createWorkflowNode,
  newWorkflowId,
  newWorkflowNodeId,
} from '../../shared/workflows/defaults';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../shared/workflows/types';
import type {
  WorkflowBackend,
  WorkflowDefinition,
  WorkflowGraph,
  WorkflowIssue,
  WorkflowMediaKind,
  WorkflowProgressEvent,
  WorkflowRuntime,
  WorkflowRunLogEntry,
  WorkflowRunState,
  WorkflowSettings,
} from '../../shared/workflows/types';
import { validateWorkflow } from '../../shared/workflows/validate';

/** Per-store logger. @const {Logger} */
const log = new Logger('renderer/stores/workflowStore');

const MAX_RUN_HISTORY = 20;
const MAX_RUN_EVENTS = 80;

/** Builds a fresh backend availability map with every backend enabled. */
function initialBackendStatus(): Record<WorkflowBackend, boolean> {
  return WORKFLOW_BACKENDS.reduce<Record<WorkflowBackend, boolean>>(
    (status, backend) => {
      status[backend] = true;
      return status;
    },
    {} as Record<WorkflowBackend, boolean>,
  );
}

/** Deep-enough copy of a definition so editing never mutates a saved library entry. */
function cloneDefinition(definition: WorkflowDefinition): WorkflowDefinition {
  return {
    ...definition,
    graph: {
      nodes: definition.graph.nodes.map((node) => ({ ...node, position: { ...node.position }, data: { ...node.data } })),
      edges: definition.graph.edges.map((edge) => ({ ...edge })),
    },
    settings: { ...definition.settings },
  };
}

function workflowBridge(): WorkflowBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { electronAPI?: WorkflowBridge }).electronAPI ?? null;
}

function upsertDefinition(definitions: WorkflowDefinition[], definition: WorkflowDefinition): WorkflowDefinition[] {
  const index = definitions.findIndex((item) => item.id === definition.id);
  if (index === -1) return [...definitions, cloneDefinition(definition)];
  return definitions.map((item) => (item.id === definition.id ? cloneDefinition(definition) : item));
}

function activationPatch(state: WorkflowState, definition: WorkflowDefinition, dirty: boolean): Partial<WorkflowState> {
  const activeDefinition = cloneDefinition(definition);
  const nextState: WorkflowState = { ...state, detectedMediaKind: null, runtimeInputPath: null };
  return {
    activeDefinition,
    selectedNodeId: null,
    detectedMediaKind: null,
    runtimeInputPath: null,
    validationIssues: issuesForState(nextState, activeDefinition),
    isDirty: dirty,
  };
}

function effectiveMediaKind(state: WorkflowState, definition: WorkflowDefinition | null): WorkflowMediaKind | undefined {
  if (state.detectedMediaKind && state.detectedMediaKind !== 'unknown') return state.detectedMediaKind;
  const input = definition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
  if (input?.data.kind === WORKFLOW_KIND.INPUT && input.data.mediaKind && input.data.mediaKind !== 'unknown') {
    return input.data.mediaKind;
  }
  return undefined;
}

function issuesForState(state: WorkflowState, definition: WorkflowDefinition | null = state.activeDefinition): WorkflowIssue[] {
  if (!definition) return [];
  const availableBackends = WORKFLOW_BACKENDS.filter((backend) => state.backendStatus[backend]);
  const runtime: WorkflowRuntime = {
    inputPath: state.runtimeInputPath ?? undefined,
    mediaKind: effectiveMediaKind(state, definition),
  };
  return validateWorkflow(definition, { ...runtime, availableBackends });
}

function pruneRuns(
  runs: Record<string, WorkflowRunState>,
  selectedRunId: string | null,
): { runs: Record<string, WorkflowRunState>; selectedRunId: string | null } {
  const ids = Object.keys(runs);
  if (ids.length <= MAX_RUN_HISTORY) return { runs, selectedRunId };
  const ordered = ids
    .map((id, index) => ({ run: runs[id], index }))
    .sort((a, b) => b.run.updatedAt - a.run.updatedAt || b.run.startedAt - a.run.startedAt || b.index - a.index)
    .map(({ run }) => run);
  const retained = new Set(ordered.slice(0, MAX_RUN_HISTORY).map((run) => run.runId));
  const next: Record<string, WorkflowRunState> = {};
  for (const id of ids) {
    if (retained.has(id)) next[id] = runs[id];
  }
  return {
    runs: next,
    selectedRunId: selectedRunId && retained.has(selectedRunId) ? selectedRunId : (ordered[0]?.runId ?? null),
  };
}

function isMeaningfulRunEvent(
  previous: WorkflowRunState,
  event: WorkflowProgressEvent,
  next: Pick<WorkflowRunState, 'message' | 'outputPath' | 'error' | 'nodeStatuses'>,
): boolean {
  return (
    previous.status !== event.status ||
    event.status === WORKFLOW_RUN_STATUS.SUCCEEDED ||
    event.status === WORKFLOW_RUN_STATUS.FAILED ||
    event.status === WORKFLOW_RUN_STATUS.CANCELLED ||
    (Boolean(event.nodeId) && previous.nodeStatuses[event.nodeId] !== event.status) ||
    next.message !== previous.message ||
    next.outputPath !== previous.outputPath ||
    next.error !== previous.error
  );
}

function createRunLogEntry(event: WorkflowProgressEvent, timestamp: number): WorkflowRunLogEntry {
  const message = event.message ?? event.error;
  return {
    timestamp,
    status: event.status,
    ...(message !== undefined ? { message } : {}),
    ...(event.nodeId ? { nodeId: event.nodeId } : {}),
  };
}

function isActiveWorkflowRun(run: WorkflowRunState): boolean {
  return run.status === WORKFLOW_RUN_STATUS.QUEUED || run.status === WORKFLOW_RUN_STATUS.RUNNING;
}

/**
 * Returns the most recently updated workflow run from store state.
 *
 * @param state - Current workflow store state.
 * @returns The latest run, or `undefined` when no runs exist.
 */
export function latestWorkflowRun(state: WorkflowState): WorkflowRunState | undefined {
  const ids = Object.keys(state.runs);
  let latest: WorkflowRunState | undefined;
  for (const id of ids) {
    const run = state.runs[id];
    if (!latest) {
      latest = run;
      continue;
    }
    if (run.updatedAt > latest.updatedAt || (run.updatedAt === latest.updatedAt && run.startedAt >= latest.startedAt)) {
      latest = run;
    }
  }
  return latest;
}

/**
 * Resolves the run currently selected in the UI, falling back to the latest run.
 *
 * @param state - Current workflow store state.
 * @returns The selected or latest run, or `undefined` when none is available.
 */
export function currentWorkflowRun(state: WorkflowState): WorkflowRunState | undefined {
  if (state.selectedRunId) {
    const selected = state.runs[state.selectedRunId];
    if (selected) return selected;
  }
  return latestWorkflowRun(state);
}

/**
 * Resolves the runs that are queued or running right now.
 *
 * Actions that steer a live run (cancel) must target these runs, not
 * {@link latestWorkflowRun}: the latest run by `updatedAt` is whichever run
 * reported last, so a run that keeps emitting progress stays the "latest" even
 * after a newer run has been started. Cancelling that one leaves the actual
 * run going.
 *
 * @param state - Current workflow store state.
 * @returns Every queued or running run, newest update first.
 */
export function activeWorkflowRuns(state: WorkflowState): WorkflowRunState[] {
  return Object.values(state.runs)
    .filter((run) => isActiveWorkflowRun(run))
    .sort((left, right) => right.updatedAt - left.updatedAt || right.startedAt - left.startedAt);
}

/**
 * Resolves the run that is queued or running right now.
 *
 * @param state - Current workflow store state.
 * @returns The active run, or `undefined` when no run is queued or running.
 */
export function activeWorkflowRun(state: WorkflowState): WorkflowRunState | undefined {
  return activeWorkflowRuns(state)[0];
}

let initialization: Promise<WorkflowDefinition[]> | null = null;

/** Produces the state patch shared by all graph mutations. */
function graphPatch(
  state: WorkflowState,
  graph: WorkflowGraph,
  selectedNodeId: string | null = state.selectedNodeId,
  clearDetectedMediaKind = false,
): Partial<WorkflowState> {
  const activeDefinition = state.activeDefinition ? { ...state.activeDefinition, graph, updatedAt: Date.now() } : state.activeDefinition;
  if (!activeDefinition) return {};
  const hasInput = graph.nodes.some((node) => node.kind === WORKFLOW_KIND.INPUT);
  const detectedMediaKind = clearDetectedMediaKind || (!hasInput && !state.runtimeInputPath) ? null : state.detectedMediaKind;
  const nextState: WorkflowState = { ...state, detectedMediaKind };
  return {
    activeDefinition,
    selectedNodeId,
    detectedMediaKind,
    validationIssues: issuesForState(nextState, activeDefinition),
    isDirty: true,
  };
}

/** Zustand store backing the Workflows editor. @const */
export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  definitions: [],
  activeDefinition: null,
  selectedNodeId: null,
  validationIssues: [],
  isDirty: false,
  isInitialized: false,
  runs: {},
  runtimeInputPath: null,
  detectedMediaKind: null,
  selectedRunId: null,
  backendStatus: initialBackendStatus(),

  setDefinitions: (definitions) => set({ definitions }),

  initialize: () => {
    if (initialization) return initialization;
    const invoke = workflowBridge()?.workflowList;
    const task = (async () => {
      let definitions = get().definitions.map(cloneDefinition);
      if (invoke) {
        try {
          const listed = await bridgePromise(() => invoke());
          if (Array.isArray(listed)) definitions = listed.map(cloneDefinition);
        } catch (err) {
          log.debug('workflowList failed', err);
        }
      }
      set({ definitions, isInitialized: true });
      return definitions;
    })();
    initialization = task;
    void task.then(
      () => {
        if (initialization === task) initialization = null;
      },
      () => {
        if (initialization === task) initialization = null;
      },
    );
    return task;
  },

  newWorkflow: () => {
    const activeDefinition = createWorkflowDefinition(newWorkflowId(), DEFAULT_WORKFLOW_NAME);
    log.info(activeDefinition.id);
    const nextState: WorkflowState = { ...get(), detectedMediaKind: null, runtimeInputPath: null };
    set({
      activeDefinition,
      selectedNodeId: null,
      detectedMediaKind: null,
      runtimeInputPath: null,
      validationIssues: issuesForState(nextState, activeDefinition),
      isDirty: true,
    });
  },

  loadWorkflow: async (id) => {
    const local = get().definitions.find((definition) => definition.id === id);
    const fallback = local ? cloneDefinition(local) : null;
    if (fallback) set(activationPatch(get(), fallback, false));
    const invoke = workflowBridge()?.workflowGet;
    if (!invoke) return fallback;
    try {
      const remote = await bridgePromise(() => invoke(id));
      if (!remote) return fallback;
      const definition = cloneDefinition(remote);
      set((state) => ({ definitions: upsertDefinition(state.definitions, definition), ...activationPatch(state, definition, false) }));
      return cloneDefinition(definition);
    } catch (err) {
      log.debug('workflowGet failed', err);
      return fallback;
    }
  },

  saveWorkflow: async () => {
    const previous = get();
    const active = previous.activeDefinition;
    if (!active) return null;
    const saved = { ...cloneDefinition(active), updatedAt: Date.now() };
    set({
      definitions: upsertDefinition(previous.definitions, saved),
      activeDefinition: cloneDefinition(saved),
      isDirty: false,
    });
    const invoke = workflowBridge()?.workflowSave;
    if (!invoke) return cloneDefinition(saved);
    try {
      const persisted = await bridgePromise(() => invoke(cloneDefinition(saved)));
      const definition = cloneDefinition(persisted);
      set((state) => ({
        definitions: upsertDefinition(state.definitions, definition),
        activeDefinition: cloneDefinition(definition),
        isDirty: false,
      }));
      log.info(definition.id);
      return cloneDefinition(definition);
    } catch (err) {
      set({
        definitions: previous.definitions,
        activeDefinition: previous.activeDefinition,
        selectedNodeId: previous.selectedNodeId,
        validationIssues: previous.validationIssues,
        isDirty: previous.isDirty,
      });
      log.debug('workflowSave failed', err);
      return null;
    }
  },

  saveWorkflowAs: async (name) => {
    const trimmed = name.trim();
    const previous = get();
    const active = previous.activeDefinition;
    if (!trimmed || !active) return null;
    const now = Date.now();
    const saved: WorkflowDefinition = {
      ...cloneDefinition(active),
      id: newWorkflowId(),
      name: trimmed,
      createdAt: now,
      updatedAt: now,
    };
    set({
      definitions: upsertDefinition(previous.definitions, saved),
      activeDefinition: cloneDefinition(saved),
      isDirty: false,
    });
    const invoke = workflowBridge()?.workflowSave;
    if (!invoke) return cloneDefinition(saved);
    try {
      const persisted = await bridgePromise(() => invoke(cloneDefinition(saved)));
      const definition = cloneDefinition(persisted);
      set((state) => ({
        definitions: upsertDefinition(state.definitions, definition),
        activeDefinition: cloneDefinition(definition),
        isDirty: false,
      }));
      return cloneDefinition(definition);
    } catch (err) {
      set({
        definitions: previous.definitions,
        activeDefinition: previous.activeDefinition,
        selectedNodeId: previous.selectedNodeId,
        validationIssues: previous.validationIssues,
        isDirty: previous.isDirty,
      });
      log.debug('workflowSaveAs failed', err);
      return null;
    }
  },

  deleteWorkflow: async (id) => {
    const invoke = workflowBridge()?.workflowDelete;
    if (!invoke) return false;
    try {
      const deleted = await bridgePromise(() => invoke(id));
      if (!deleted) return false;
      set((state) => {
        const definitions = state.definitions.filter((definition) => definition.id !== id);
        if (state.activeDefinition?.id !== id) return { definitions };
        const activeDefinition = createWorkflowDefinition(newWorkflowId(), DEFAULT_WORKFLOW_NAME);
        const nextState: WorkflowState = { ...state, detectedMediaKind: null, runtimeInputPath: null };
        return {
          definitions,
          activeDefinition,
          selectedNodeId: null,
          detectedMediaKind: null,
          runtimeInputPath: null,
          validationIssues: issuesForState(nextState, activeDefinition),
          isDirty: true,
        };
      });
      return true;
    } catch (err) {
      log.debug('workflowDelete failed', err);
      return false;
    }
  },

  duplicateWorkflow: async (id) => {
    const invoke = workflowBridge()?.workflowDuplicate;
    if (!invoke) return null;
    try {
      const duplicated = await bridgePromise(() => invoke({ id }));
      if (!duplicated) return null;
      const definition = cloneDefinition(duplicated);
      set((state) => ({
        definitions: upsertDefinition(state.definitions, definition),
        ...activationPatch(state, definition, false),
      }));
      return cloneDefinition(definition);
    } catch (err) {
      log.debug('workflowDuplicate failed', err);
      return null;
    }
  },

  importWorkflow: async () => {
    const invoke = workflowBridge()?.workflowImport;
    if (!invoke) return null;
    try {
      const imported = await bridgePromise(() => invoke());
      if (!imported) return null;
      const definition = cloneDefinition(imported);
      set((state) => ({
        definitions: upsertDefinition(state.definitions, definition),
        ...activationPatch(state, definition, false),
      }));
      return cloneDefinition(definition);
    } catch (err) {
      log.debug('workflowImport failed', err);
      return null;
    }
  },

  exportWorkflow: async (id) => {
    const invoke = workflowBridge()?.workflowExport;
    if (!invoke || !id) return null;
    try {
      return (await bridgePromise(() => invoke(id))) ?? null;
    } catch (err) {
      log.debug('workflowExport failed', err);
      return null;
    }
  },

  renameWorkflow: (name) =>
    set((state) => ({
      activeDefinition: state.activeDefinition ? { ...state.activeDefinition, name, updatedAt: Date.now() } : null,
      isDirty: state.activeDefinition ? true : state.isDirty,
    })),

  updateSettings: (patch: Partial<WorkflowSettings>) =>
    set((state) => {
      if (!state.activeDefinition) return {};
      const settings: WorkflowSettings = { ...state.activeDefinition.settings };
      for (const [key, value] of Object.entries(patch)) {
        if (value !== undefined) (settings as unknown as Record<string, unknown>)[key] = value;
      }
      const activeDefinition = { ...state.activeDefinition, settings, updatedAt: Date.now() };
      return { activeDefinition, validationIssues: issuesForState(state, activeDefinition), isDirty: true };
    }),

  selectNode: (id) => set({ selectedNodeId: id }),

  addNode: (kind, position) => {
    const state = get();
    if (!state.activeDefinition) return '';
    const id = newWorkflowNodeId();
    const node = createWorkflowNode(id, kind, position);
    const graph = {
      ...state.activeDefinition.graph,
      nodes: [...state.activeDefinition.graph.nodes, node],
    };
    set(graphPatch(state, graph, id));
    return id;
  },

  removeNode: (id) => {
    const state = get();
    if (!state.activeDefinition) return;
    const graph = {
      nodes: state.activeDefinition.graph.nodes.filter((node) => node.id !== id),
      edges: state.activeDefinition.graph.edges.filter((edge) => edge.source !== id && edge.target !== id),
    };
    set(graphPatch(state, graph, state.selectedNodeId === id ? null : state.selectedNodeId));
  },

  updateNode: (id, patch) => {
    const state = get();
    if (!state.activeDefinition) return;
    const existing = state.activeDefinition.graph.nodes.find((node) => node.id === id);
    const graph = {
      ...state.activeDefinition.graph,
      nodes: state.activeDefinition.graph.nodes.map((node) => (node.id === id ? { ...node, ...patch, id: node.id } : node)),
    };
    const inputDataChanged = existing?.kind === WORKFLOW_KIND.INPUT && patch.data !== undefined;
    set(graphPatch(state, graph, state.selectedNodeId, inputDataChanged));
  },

  addEdge: (edge) => {
    const state = get();
    if (!state.activeDefinition) return;
    const exists = state.activeDefinition.graph.edges.some((current) => current.source === edge.source && current.target === edge.target);
    if (exists) return;
    const graph = {
      ...state.activeDefinition.graph,
      edges: [...state.activeDefinition.graph.edges, { ...edge, id: edge.id || newWorkflowNodeId() }],
    };
    set(graphPatch(state, graph));
  },

  replaceEdge: (id, patch) => {
    const state = get();
    const definition = state.activeDefinition;
    if (!definition) return;
    const existing = definition.graph.edges.find((edge) => edge.id === id);
    if (!existing) return;
    const next = { ...existing };
    if (patch.source !== undefined) next.source = patch.source;
    if (patch.target !== undefined) next.target = patch.target;
    if (Object.prototype.hasOwnProperty.call(patch, 'sourceHandle')) next.sourceHandle = patch.sourceHandle;
    if (Object.prototype.hasOwnProperty.call(patch, 'targetHandle')) next.targetHandle = patch.targetHandle;
    if (!next.source || !next.target || next.source === next.target) return;
    if (!definition.graph.nodes.some((node) => node.id === next.source)) return;
    if (!definition.graph.nodes.some((node) => node.id === next.target)) return;
    const duplicate = definition.graph.edges.some((edge) => edge.id !== id && edge.source === next.source && edge.target === next.target);
    if (duplicate) return;
    const graph = {
      ...definition.graph,
      edges: definition.graph.edges.map((edge) => (edge.id === id ? next : edge)),
    };
    set(graphPatch(state, graph));
  },

  removeEdge: (id) => {
    const state = get();
    if (!state.activeDefinition) return;
    const graph = {
      ...state.activeDefinition.graph,
      edges: state.activeDefinition.graph.edges.filter((edge) => edge.id !== id),
    };
    set(graphPatch(state, graph));
  },

  validate: () => {
    const state = get();
    if (!state.activeDefinition) {
      set({ validationIssues: [] });
      return [];
    }
    const issues = issuesForState(state);
    set({ validationIssues: issues });
    return issues;
  },

  setBackendStatus: (backend, available) =>
    set((state) => {
      const backendStatus = { ...state.backendStatus, [backend]: available };
      const activeDefinition = state.activeDefinition;
      return {
        backendStatus,
        validationIssues: issuesForState({ ...state, backendStatus }, activeDefinition),
      };
    }),

  setRuntimeInputPath: (path) =>
    set((state) => ({
      runtimeInputPath: path,
      detectedMediaKind: null,
      validationIssues: issuesForState({ ...state, runtimeInputPath: path, detectedMediaKind: null }),
    })),

  setDetectedMediaKind: (mediaKind) =>
    set((state) => ({
      detectedMediaKind: mediaKind,
      validationIssues: issuesForState({ ...state, detectedMediaKind: mediaKind }),
    })),

  selectRun: (runId) => set({ selectedRunId: runId }),

  clearRuns: () =>
    set((state) => {
      const runs = Object.fromEntries(Object.entries(state.runs).filter(([, run]) => isActiveWorkflowRun(run)));
      const selectedRunId = state.selectedRunId && runs[state.selectedRunId] ? state.selectedRunId : null;
      return { runs, selectedRunId };
    }),

  startRun: (runId, workflowId, workflowName) =>
    set((state) => {
      const timestamp = Date.now();
      const run: WorkflowRunState = {
        runId,
        status: WORKFLOW_RUN_STATUS.QUEUED,
        progress: 0,
        workflowId: workflowId ?? state.activeDefinition?.id ?? '',
        workflowName: workflowName ?? state.activeDefinition?.name ?? '',
        startedAt: timestamp,
        updatedAt: timestamp,
        nodeStatuses: {},
        nodeProgress: {},
        events: [],
        ...(state.runtimeInputPath ? { runtimeInputPath: state.runtimeInputPath } : {}),
      };
      return pruneRuns({ ...state.runs, [runId]: run }, runId);
    }),

  updateRun: (event) =>
    set((state) => {
      const previous = state.runs[event.runId];
      if (!previous) return {};
      const timestamp = Date.now();
      const nodeStatuses = event.nodeId ? { ...previous.nodeStatuses, [event.nodeId]: event.status } : previous.nodeStatuses;
      const message = event.message !== undefined ? event.message : previous.message;
      const outputPath = event.outputPath !== undefined ? event.outputPath : previous.outputPath;
      const error = event.error !== undefined ? event.error : previous.error;
      const nodeProgress =
        event.nodeId && event.nodeProgress !== undefined
          ? { ...(previous.nodeProgress ?? {}), [event.nodeId]: event.nodeProgress }
          : previous.nodeProgress;
      const nextDetails = { message, outputPath, error, nodeStatuses };
      const events = isMeaningfulRunEvent(previous, event, nextDetails)
        ? [...previous.events, createRunLogEntry(event, timestamp)].slice(-MAX_RUN_EVENTS)
        : previous.events.slice(-MAX_RUN_EVENTS);
      const run: WorkflowRunState = {
        ...previous,
        status: event.status,
        progress: event.progress ?? previous.progress,
        workflowId: previous.workflowId || event.workflowId,
        message,
        outputPath,
        error,
        nodeStatuses,
        nodeProgress,
        events,
        updatedAt: timestamp,
      };
      return pruneRuns({ ...state.runs, [event.runId]: run }, state.selectedRunId);
    }),
}));
