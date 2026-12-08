/**
 * @fileoverview Compiles a validated workflow definition into a normalized,
 * deterministic execution plan for the main-process runner.
 */

import type { WorkflowDefinition, WorkflowPlan, WorkflowRuntime, WorkflowStep } from './types';
import { isExecutableWorkflowNodeKind } from './node-kinds';
import { resolveWorkflowReferences } from './references';
import { topologicalNodeOrder, validateWorkflow } from './validate';

const DEFAULT_INTERMEDIATE_EXTENSION = 'bin';
const EXTENSION_RE = /^[a-z0-9]{1,10}$/;

/** Sanitizes an output-node extension for intermediate temp files. */
export function sanitizeWorkflowExtension(extension: unknown): string {
  if (typeof extension !== 'string') return DEFAULT_INTERMEDIATE_EXTENSION;
  const normalized = extension.trim().toLowerCase().replace(/^\.+/, '');
  return EXTENSION_RE.test(normalized) ? normalized : DEFAULT_INTERMEDIATE_EXTENSION;
}

/** Builds a deterministic intermediate output path for a compiled step. */
export function workflowTempPath(runtime: WorkflowRuntime, nodeId: string, index: number, extension?: string): string {
  const root = runtime.tempRoot ?? 'workflows';
  const separator = root.endsWith('/') || root.endsWith('\\') ? '' : '/';
  const ext = sanitizeWorkflowExtension(extension);
  return `${root}${separator}step-${String(index).padStart(3, '0')}-${nodeId}.${ext}`;
}

/** Resolves the source input path from runtime override or input nodes. */
function resolveInputPath(definition: WorkflowDefinition, runtime: WorkflowRuntime): string | undefined {
  if (runtime.inputPath) return runtime.inputPath;
  const input = definition.graph.nodes.find((node) => node.kind === 'input');
  if (!input) return undefined;
  return (input.data as { path?: string }).path || undefined;
}

/** Resolves the final output path from runtime override or output nodes. */
function resolveOutputPath(definition: WorkflowDefinition, runtime: WorkflowRuntime): string | undefined {
  if (runtime.outputPath) return runtime.outputPath;
  const output = definition.graph.nodes.find((node) => node.kind === 'output');
  if (!output) return undefined;
  return (output.data as { path?: string }).path || undefined;
}

/**
 * Validates, orders, and compiles an workflow. When validation fails the
 * returned plan is marked invalid and contains no steps, so callers never run a
 * partially compiled graph.
 */
export function compileWorkflow(definition: WorkflowDefinition, runtime: WorkflowRuntime = {}): WorkflowPlan {
  const issues = validateWorkflow(definition, runtime);
  if (issues.length > 0) {
    const total = definition.graph.nodes?.length ?? 0;
    return {
      valid: false,
      steps: [],
      issues,
      inputPath: resolveInputPath(definition, runtime),
      outputPath: resolveOutputPath(definition, runtime),
      summary: `Invalid workflow: ${total} node(s), ${issues.length} issue(s).`,
    };
  }

  const order = topologicalNodeOrder(definition);
  const byId = new Map(definition.graph.nodes.map((node) => [node.id, node]));
  const finalOutputPath = resolveOutputPath(definition, runtime) as string;
  const outputNode = definition.graph.nodes.find((node) => node.kind === 'output');
  const intermediateExtension = (outputNode?.data as { extension?: string } | undefined)?.extension;
  const steps: WorkflowStep[] = [];
  const outputs = new Map<string, Record<string, unknown>>();
  let previousRef = '{{previous.output}}';

  for (const id of order) {
    const node = byId.get(id);
    if (!node || !isExecutableWorkflowNodeKind(node.kind)) continue;
    const data = node.data as { backend?: string; options?: Record<string, unknown>; outputTemplate?: string };
    const options = resolveWorkflowReferences(data.options ?? {}, Object.fromEntries(outputs)) as Record<string, unknown>;
    const outputPath = workflowTempPath(runtime, id, steps.length, intermediateExtension);
    const step: WorkflowStep = {
      nodeId: node.id,
      stageId: node.stageId,
      kind: node.kind,
      backend: (data.backend ?? definition.settings.defaultBackend) as WorkflowStep['backend'],
      inputRef: previousRef,
      outputPath,
      options,
    };
    steps.push(step);
    outputs.set(node.id, { output: outputPath });
    previousRef = `{{${node.id}.output}}`;
  }

  const last = steps[steps.length - 1];
  if (last) last.outputPath = finalOutputPath;

  return {
    valid: true,
    steps,
    issues: [],
    inputPath: resolveInputPath(definition, runtime),
    outputPath: finalOutputPath,
    summary: `${steps.length} step(s): ${steps.map((step) => step.kind).join(' -> ') || 'none'}`,
  };
}
