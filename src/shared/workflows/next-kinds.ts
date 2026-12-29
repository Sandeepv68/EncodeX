/**
 * @fileoverview Selection-aware successor filtering for the workflow node palette.
 *
 * The runner compiles a workflow into a single linear sequence of executable
 * steps where each step reads the previous step's intermediate file. Clicking a
 * palette entry splices a new node after the selected node (or before a selected
 * output node), so the palette must only offer node kinds that can meaningfully
 * consume what that position in the chain actually produces.
 */

import { WORKFLOW_NODE_KINDS, workflowOperationSupportsMedia } from './node-kinds';
import { WORKFLOW_KIND } from './types';
import type { WorkflowDefinition, WorkflowMediaKind, WorkflowNode, WorkflowNodeKind } from './types';
import { workflowOperationChain } from './input-source';
import { canonicalWorkflowNodeKinds, workflowFlowAfterNode, workflowFlowForInputMediaKind, workflowFlowSuccessors } from './flow';
import type { ExecutableWorkflowNode, WorkflowFlowState } from './next-kinds.types';

/**
 * Legacy palette filter used when nothing is selected: input/output are always
 * offered and executable kinds are filtered only by the input media kind.
 * @param {WorkflowMediaKind} effectiveMediaKind - Effective input media kind.
 * @returns {WorkflowNodeKind[]} Node kinds compatible with the workflow input.
 */
function legacyPaletteKinds(effectiveMediaKind: WorkflowMediaKind): WorkflowNodeKind[] {
  return WORKFLOW_NODE_KINDS.filter(
    (kind) =>
      kind === 'input' ||
      kind === 'output' ||
      effectiveMediaKind === 'unknown' ||
      workflowOperationSupportsMedia(kind, effectiveMediaKind),
  );
}

/**
 * Kinds offered when the input node itself is selected: never another input,
 * always an output destination, and operations compatible with the input.
 * @param {WorkflowMediaKind} inputMediaKind - Effective input media kind.
 * @returns {WorkflowNodeKind[]} Node kinds that can follow the input directly.
 */
function inputSuccessors(inputMediaKind: WorkflowMediaKind): WorkflowNodeKind[] {
  return WORKFLOW_NODE_KINDS.filter(
    (kind) => kind === WORKFLOW_KIND.OUTPUT || (kind !== WORKFLOW_KIND.INPUT && workflowOperationSupportsMedia(kind, inputMediaKind)),
  );
}

/**
 * Narrows a workflow node to one the runner can execute.
 * @param {WorkflowNode} node - Node to inspect.
 * @returns {boolean} True when the node's kind is executable.
 */
function isExecutableNode(node: WorkflowNode): node is ExecutableWorkflowNode {
  return node.kind !== WORKFLOW_KIND.INPUT && node.kind !== WORKFLOW_KIND.OUTPUT;
}

/**
 * Folds the executable chain in runner order up to and including `targetId` to
 * find the media flow leaving that node.
 * @param {WorkflowDefinition} definition - Active workflow definition.
 * @param {string} targetId - Id of the node whose output flow is needed.
 * @param {WorkflowFlowState} baseFlow - Flow entering the first executable node.
 * @returns {WorkflowFlowState} Flow leaving `targetId` (or the chain end fallback).
 */
function flowAfterChainNode(definition: WorkflowDefinition, targetId: string, baseFlow: WorkflowFlowState): WorkflowFlowState {
  const chain = workflowOperationChain(definition);
  const byId = new Map(definition.graph.nodes.map((node) => [node.id, node]));
  let current = baseFlow;
  for (const id of chain) {
    const node = byId.get(id);
    if (!node || !isExecutableNode(node)) continue;
    current = workflowFlowAfterNode(node, current);
    if (id === targetId) return current;
  }
  return current;
}

/**
 * Finds the node immediately feeding `selected` in execution order so palette
 * additions (which are spliced before `output`) match what feeds that position.
 * @param {WorkflowDefinition} definition - Active workflow definition.
 * @param {WorkflowNode} selected - Selected node (typically the output node).
 * @returns {WorkflowNode | undefined} The node whose output reaches the insertion point.
 */
function insertionPredecessor(definition: WorkflowDefinition, selected: WorkflowNode): WorkflowNode | undefined {
  const byId = new Map(definition.graph.nodes.map((node) => [node.id, node]));
  const chain = workflowOperationChain(definition);
  const directSourceIds = new Set((definition.graph.edges ?? []).filter((edge) => edge.target === selected.id).map((edge) => edge.source));

  for (let index = chain.length - 1; index >= 0; index -= 1) {
    const id = chain[index];
    if (directSourceIds.has(id)) return byId.get(id);
  }

  const directNode = definition.graph.nodes.find((node) => directSourceIds.has(node.id));
  if (directNode) return directNode;

  const lastChainId = chain[chain.length - 1];
  if (lastChainId) return byId.get(lastChainId);
  return definition.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
}

/**
 * Returns the node kinds that should be offered in the node palette for the
 * current selection and detected/input media kind.
 *
 * - Nothing selected: legacy input-media-kind filtering (keeps `input` and
 *   `output` available, filters operations by input media kind).
 * - `input` selected: every kind except `input`, filtered for the input media.
 * - `compressImage` selected: `compressImage` and `output` only.
 * - `extractAudio` (or any audio-only result) selected: `output` only.
 * - Other operations: kinds that can consume the step's output (e.g. Remux with
 *   video-only maps drops `extractAudio`; Demux selecting multiple streams only
 *   offers `output` because no single intermediate file is produced).
 * - `output` selected: kinds that can be inserted between its predecessor and
 *   itself (never `input` or another `output`).
 * @param {WorkflowDefinition | null | undefined} definition - Active workflow definition.
 * @param {string | null | undefined} selectedNodeId - Currently selected node id, if any.
 * @param {WorkflowMediaKind | null} [detectedMediaKind] - Probed input media kind, if known.
 * @returns {WorkflowNodeKind[]} Palette node kinds in canonical order.
 */
export function workflowPaletteNodeKinds(
  definition: WorkflowDefinition | null | undefined,
  selectedNodeId: string | null | undefined,
  detectedMediaKind?: WorkflowMediaKind | null,
): WorkflowNodeKind[] {
  const inputNode = definition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
  const inputMediaKind: WorkflowMediaKind =
    inputNode?.data.kind === WORKFLOW_KIND.INPUT ? (inputNode.data.mediaKind ?? 'unknown') : 'unknown';
  const effectiveMediaKind: WorkflowMediaKind = detectedMediaKind && detectedMediaKind !== 'unknown' ? detectedMediaKind : inputMediaKind;

  const selected = selectedNodeId ? definition?.graph.nodes.find((node) => node.id === selectedNodeId) : undefined;

  if (!definition || !selected) {
    return legacyPaletteKinds(effectiveMediaKind);
  }

  if (selected.kind === WORKFLOW_KIND.OUTPUT) {
    const predecessor = insertionPredecessor(definition, selected);
    if (!predecessor || predecessor.kind === WORKFLOW_KIND.INPUT) {
      return inputSuccessors(effectiveMediaKind).filter((kind) => kind !== WORKFLOW_KIND.OUTPUT);
    }
    const after = flowAfterChainNode(definition, predecessor.id, workflowFlowForInputMediaKind(effectiveMediaKind));
    return workflowFlowSuccessors(after, effectiveMediaKind).filter((kind) => kind !== WORKFLOW_KIND.OUTPUT);
  }

  if (selected.kind === WORKFLOW_KIND.INPUT) {
    return inputSuccessors(effectiveMediaKind);
  }

  const after = flowAfterChainNode(definition, selected.id, workflowFlowForInputMediaKind(effectiveMediaKind));

  if (selected.kind === WORKFLOW_KIND.COMPRESS_IMAGE) {
    if (after.chainBroken) return canonicalWorkflowNodeKinds([WORKFLOW_KIND.OUTPUT]);
    return canonicalWorkflowNodeKinds([WORKFLOW_KIND.COMPRESS_IMAGE, WORKFLOW_KIND.OUTPUT]);
  }

  return workflowFlowSuccessors(after, effectiveMediaKind);
}
