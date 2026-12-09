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
const TEMPLATE_TOKEN_RE = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
const UNSAFE_PATH_CHARS_RE = /[<>"|?*\u0000-\u001f]/g;

/** Sanitizes an output-node extension for intermediate temp files. */
export function sanitizeWorkflowExtension(extension: unknown): string {
  const explicit = explicitExtension(extension);
  return explicit ?? DEFAULT_INTERMEDIATE_EXTENSION;
}

/** Returns a usable extension only when the caller supplied one explicitly. */
function explicitExtension(extension: unknown): string | undefined {
  if (typeof extension !== 'string') return undefined;
  const normalized = extension.trim().toLowerCase().replace(/^\.+/, '');
  return EXTENSION_RE.test(normalized) ? normalized : undefined;
}

/** Builds a deterministic intermediate output path for a compiled step. */
export function workflowTempPath(runtime: WorkflowRuntime, nodeId: string, index: number, extension?: string): string {
  const root = runtime.tempRoot ?? 'workflows';
  const separator = root.endsWith('/') || root.endsWith('\\') ? '' : '/';
  const ext = sanitizeWorkflowExtension(extension);
  return `${root}${separator}step-${String(index).padStart(3, '0')}-${nodeId}.${ext}`;
}

/** True when the final path segment already carries a file extension. */
function hasExtension(path: string): boolean {
  const segment = path.replace(/\\/g, '/').split('/').pop() ?? '';
  return /\.[^./]+$/.test(segment);
}

/**
 * Appends the output-node extension to a final path that does not already name
 * an extension, so a path such as `out/final` becomes `out/final.mp4` instead
 * of failing in FFmpeg. Paths that already include an extension, or that have
 * no usable extension, are returned unchanged.
 */
export function applyWorkflowOutputExtension(outputPath: string | undefined, extension: unknown): string | undefined {
  if (!outputPath) return outputPath;
  const ext = explicitExtension(extension);
  if (!ext || hasExtension(outputPath)) return outputPath;
  const trimmed = outputPath.replace(/[\\/]+$/, '');
  if (!trimmed) return outputPath;
  return `${trimmed}.${ext}`;
}

/**
 * Substitutes `{{token}}` placeholders in a per-node output template and
 * normalizes the result into a relative path. Unsafe characters are replaced,
 * absolute prefixes are dropped, and `..` segments are removed so a template
 * can never escape the run's temporary directory. Returns `undefined` when the
 * template is empty or resolves to nothing.
 */
export function resolveWorkflowOutputTemplate(
  template: string | undefined,
  tokens: Record<string, string | undefined>,
): string | undefined {
  if (typeof template !== 'string' || !template.trim()) return undefined;
  const replaced = template.replace(TEMPLATE_TOKEN_RE, (_match, key: string) => tokens[key] ?? '');
  const segments = replaced
    .replace(/\\/g, '/')
    .replace(/^[a-zA-Z]:/, '')
    .replace(UNSAFE_PATH_CHARS_RE, '-')
    .split('/')
    .map((segment) => segment.trim())
    .filter((segment) => segment && segment !== '.' && segment !== '..');
  const relative = segments.join('/');
  return relative || undefined;
}

/** Reduces an input path to a safe base name used by output templates. */
function basenameWithoutExtension(path: string | undefined): string {
  if (!path) return 'input';
  const name = path.replace(/\\/g, '/').split('/').filter(Boolean).pop();
  if (!name) return 'input';
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const safe = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '');
  return safe || 'input';
}

/** Prefixes a normalized relative template path with the run's temp root. */
function joinUnderTempRoot(runtime: WorkflowRuntime, relative: string): string {
  const root = runtime.tempRoot ?? 'workflows';
  const separator = root.endsWith('/') || root.endsWith('\\') ? '' : '/';
  return `${root}${separator}${relative}`;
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
  const outputNode = definition.graph.nodes.find((node) => node.kind === 'output');
  const outputExtension = (outputNode?.data as { extension?: string } | undefined)?.extension;
  const inputPath = resolveInputPath(definition, runtime);
  const issues = validateWorkflow(definition, runtime);
  if (issues.length > 0) {
    const total = definition.graph.nodes?.length ?? 0;
    return {
      valid: false,
      steps: [],
      issues,
      inputPath,
      outputPath: applyWorkflowOutputExtension(resolveOutputPath(definition, runtime), outputExtension),
      summary: `Invalid workflow: ${total} node(s), ${issues.length} issue(s).`,
    };
  }

  const order = topologicalNodeOrder(definition);
  const byId = new Map(definition.graph.nodes.map((node) => [node.id, node]));
  const finalOutputPath = applyWorkflowOutputExtension(resolveOutputPath(definition, runtime), outputExtension) as string;
  const intermediateExtension = sanitizeWorkflowExtension(outputExtension);
  const steps: WorkflowStep[] = [];
  const outputs = new Map<string, Record<string, unknown>>();
  let previousRef = '{{previous.output}}';

  for (const id of order) {
    const node = byId.get(id);
    if (!node || !isExecutableWorkflowNodeKind(node.kind)) continue;
    const data = node.data as { backend?: string; options?: Record<string, unknown>; outputTemplate?: string };
    const options = resolveWorkflowReferences(data.options ?? {}, Object.fromEntries(outputs)) as Record<string, unknown>;
    const template = resolveWorkflowOutputTemplate(data.outputTemplate, {
      workflowName: definition.name,
      inputName: basenameWithoutExtension(inputPath),
      stageId: node.stageId ?? 'unstaged',
      nodeId: node.id,
      index: String(steps.length),
      ext: intermediateExtension,
    });
    const outputPath = template
      ? joinUnderTempRoot(runtime, hasExtension(template) ? template : `${template}.${intermediateExtension}`)
      : workflowTempPath(runtime, id, steps.length, outputExtension);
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
    inputPath,
    outputPath: finalOutputPath,
    summary: `${steps.length} step(s): ${steps.map((step) => step.kind).join(' -> ') || 'none'}`,
  };
}
