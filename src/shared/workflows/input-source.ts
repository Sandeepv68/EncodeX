/**
 * @fileoverview Resolves which file feeds a workflow operation node.
 *
 * A workflow compiles into a linear chain: every executable node reads the
 * previous executable node's output, and the first one reads the workflow's
 * input file. Only that first input exists as a real file while the workflow
 * is being edited, which is what the stream picker probes.
 */

import { isExecutableWorkflowNodeKind } from './node-kinds';
import { topologicalNodeOrder } from './validate';
import type { WorkflowDefinition } from './types';

/**
 * Returns the path of the file the workflow reads, preferring the runtime
 * override over the input node's stored path.
 * @param {WorkflowDefinition | null} definition - The active workflow definition.
 * @param {string} [runtimeInputPath] - Path chosen for this run, if any.
 * @returns {string | undefined} The absolute path of the source file, if known.
 */
export function workflowSourceFilePath(
  definition: WorkflowDefinition | null | undefined,
  runtimeInputPath?: string | null,
): string | undefined {
  if (runtimeInputPath) return runtimeInputPath;
  const input = definition?.graph.nodes.find((node) => node.kind === 'input');
  if (input?.data.kind === 'input' && input.data.path) return input.data.path;
  return undefined;
}

/**
 * Lists the executable node ids in the order the runner executes them.
 * @param {WorkflowDefinition | null | undefined} definition - The active workflow definition.
 * @returns {string[]} The ordered executable node ids.
 */
export function workflowOperationChain(definition: WorkflowDefinition | null | undefined): string[] {
  if (!definition) return [];
  const nodes = definition.graph.nodes ?? [];
  return topologicalNodeOrder(definition).filter((id) => {
    const node = nodes.find((entry) => entry.id === id);
    return node ? isExecutableWorkflowNodeKind(node.kind) : false;
  });
}

/**
 * Reports whether a node reads the workflow's input file directly, rather
 * than the output of an earlier operation node.
 * @param {WorkflowDefinition | null | undefined} definition - The active workflow definition.
 * @param {string} nodeId - The node to inspect.
 * @returns {boolean} True when the node consumes the workflow input file.
 */
export function nodeReadsWorkflowInput(definition: WorkflowDefinition | null | undefined, nodeId: string): boolean {
  const chain = workflowOperationChain(definition);
  return chain.length > 0 && chain[0] === nodeId;
}
