/**
 * @fileoverview Zod schemas for persisted workflow definitions and imports.
 *
 * Used on load, save, and import so untrusted JSON never reaches native code
 * unvalidated. Parsing returns the canonical `WorkflowDefinition` type.
 */

import * as z from 'zod';
import type {
  WorkflowCancelRequest,
  WorkflowDefinition,
  WorkflowDuplicateRequest,
  WorkflowExport,
  WorkflowRuntime,
  WorkflowStartRequest,
  WorkflowStore,
} from './types';
import { WORKFLOW_NODE_KINDS } from './node-kinds';
import { WORKFLOW_BACKENDS } from './defaults';
import { WORKFLOW_LIMITS, isBoundedWorkflowJsonValue } from './limits';

const requiredText = (max: number): z.ZodString => z.string().min(1).max(max);
const optionalText = (max: number): z.ZodOptional<z.ZodString> => z.string().max(max).optional();
const timestampSchema = z.number().finite().min(0).max(WORKFLOW_LIMITS.maxTimestamp);

function isRelativeWorkflowTempRoot(value: string): boolean {
  const normalized = value.trim();
  if (normalized.length === 0 || /^[a-zA-Z]:/.test(normalized) || normalized.includes('\0')) return false;
  const segments = normalized.split(/[\\/]+/);
  return segments.every((segment) => segment.length > 0 && segment !== '.' && segment !== '..');
}

/** Schema for the reusable conversion options payload. */
export const conversionOptionsSchema = z
  .record(z.string(), z.unknown())
  .refine(isBoundedWorkflowJsonValue, { message: 'Conversion options exceed the workflow JSON bounds' });

/** Schema for a canvas position. */
export const workflowPositionSchema = z.object({
  x: z.number().finite().min(-WORKFLOW_LIMITS.maxPositionMagnitude).max(WORKFLOW_LIMITS.maxPositionMagnitude),
  y: z.number().finite().min(-WORKFLOW_LIMITS.maxPositionMagnitude).max(WORKFLOW_LIMITS.maxPositionMagnitude),
});

/** Schema for the discriminated node data union. */
export const workflowNodeDataSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('input'),
    path: optionalText(WORKFLOW_LIMITS.maxStringLength),
    mediaKind: z.enum(['video', 'audio', 'image', 'unknown']).optional(),
  }),
  z.object({ kind: z.literal('stage'), name: requiredText(WORKFLOW_LIMITS.maxStringLength) }),
  z.object({
    kind: z.enum(['transcode', 'extractAudio', 'cut', 'remux', 'demux', 'compressImage']),
    backend: z.enum(WORKFLOW_BACKENDS as [string, ...string[]]).optional(),
    options: conversionOptionsSchema,
    outputTemplate: optionalText(WORKFLOW_LIMITS.maxStringLength),
  }),
  z.object({
    kind: z.literal('output'),
    path: z.string().max(WORKFLOW_LIMITS.maxStringLength),
    extension: optionalText(WORKFLOW_LIMITS.maxStringLength),
  }),
]);

/** Schema for a graph node. */
export const workflowNodeSchema = z.object({
  id: requiredText(WORKFLOW_LIMITS.maxStringLength),
  kind: z.enum(WORKFLOW_NODE_KINDS),
  label: requiredText(WORKFLOW_LIMITS.maxNameLength),
  stageId: optionalText(WORKFLOW_LIMITS.maxStringLength),
  position: workflowPositionSchema,
  data: workflowNodeDataSchema,
});

/** Schema for a graph edge. */
export const workflowEdgeSchema = z.object({
  id: requiredText(WORKFLOW_LIMITS.maxStringLength),
  source: requiredText(WORKFLOW_LIMITS.maxStringLength),
  target: requiredText(WORKFLOW_LIMITS.maxStringLength),
  sourceHandle: optionalText(WORKFLOW_LIMITS.maxStringLength),
  targetHandle: optionalText(WORKFLOW_LIMITS.maxStringLength),
});

/** Schema for a visual graph. */
export const workflowGraphSchema = z.object({
  nodes: z.array(workflowNodeSchema).max(WORKFLOW_LIMITS.maxNodesPerGraph),
  edges: z.array(workflowEdgeSchema).max(WORKFLOW_LIMITS.maxEdgesPerGraph),
});

/** Schema for persisted execution settings. */
export const workflowSettingsSchema = z.object({
  defaultBackend: z.enum(WORKFLOW_BACKENDS as [string, ...string[]]),
  tempDirectoryMode: z.enum(['app-data', 'system-temp']),
  keepIntermediateFiles: z.boolean(),
  conflictPolicy: z.enum(['overwrite', 'unique-suffix', 'prompt']),
});

function rejectUnboundedWorkflowJson(value: unknown): unknown {
  if (!isBoundedWorkflowJsonValue(value)) {
    throw new Error('Workflow payload exceeds the workflow JSON bounds');
  }
  return value;
}

/** Schema for a versioned workflow definition. */
export const workflowDefinitionSchema = z.preprocess(
  rejectUnboundedWorkflowJson,
  z.object({
    id: requiredText(WORKFLOW_LIMITS.maxIdLength),
    name: requiredText(WORKFLOW_LIMITS.maxNameLength),
    description: z.string().max(WORKFLOW_LIMITS.maxDescriptionLength).optional(),
    version: z.literal(1),
    createdAt: timestampSchema,
    updatedAt: timestampSchema,
    graph: workflowGraphSchema,
    settings: workflowSettingsSchema,
  }),
);

/** Schema for the persisted definitions file. */
export const workflowStoreSchema = z.preprocess(
  rejectUnboundedWorkflowJson,
  z.object({
    version: z.literal(1),
    workflows: z.array(workflowDefinitionSchema).max(WORKFLOW_LIMITS.maxWorkflows),
  }),
);

/** Schema for a portable JSON export. */
export const workflowExportSchema = z.preprocess(
  rejectUnboundedWorkflowJson,
  z.object({
    format: z.literal('workflow'),
    version: z.literal(1),
    exportedAt: timestampSchema,
    workflow: workflowDefinitionSchema,
  }),
);

/** Schema for the id argument of library operations. */
export const workflowIdSchema = requiredText(WORKFLOW_LIMITS.maxIdLength);

/** Schema for runtime overrides supplied at execution time. */
export const workflowRuntimeSchema = z
  .strictObject({
    inputPath: optionalText(WORKFLOW_LIMITS.maxStringLength),
    outputPath: optionalText(WORKFLOW_LIMITS.maxStringLength),
    availableBackends: z
      .array(z.enum(WORKFLOW_BACKENDS as [string, ...string[]]))
      .max(WORKFLOW_BACKENDS.length)
      .optional(),
    mediaKind: z.enum(['video', 'audio', 'image', 'unknown']).optional(),
    tempRoot: requiredText(WORKFLOW_LIMITS.maxStringLength)
      .refine(isRelativeWorkflowTempRoot, { message: 'Workflow temp root must be a relative directory name' })
      .optional(),
  })
  .refine(isBoundedWorkflowJsonValue, { message: 'Workflow runtime exceeds the workflow JSON bounds' });

/** Schema for the duplicate-library argument. */
export const workflowDuplicateRequestSchema = z.strictObject({
  id: workflowIdSchema,
  name: requiredText(WORKFLOW_LIMITS.maxNameLength).optional(),
});

/** Schema for the start-run IPC request. */
export const workflowStartRequestSchema = z.preprocess(
  rejectUnboundedWorkflowJson,
  z.strictObject({
    definition: workflowDefinitionSchema,
    runtime: workflowRuntimeSchema.optional(),
  }),
);

/** Schema for the cancel-run IPC request. */
export const workflowCancelRequestSchema = z.preprocess(
  rejectUnboundedWorkflowJson,
  z.strictObject({
    runId: workflowIdSchema,
  }),
);

function parseBoundedJson(raw: string): unknown {
  if (typeof raw !== 'string' || raw.length > WORKFLOW_LIMITS.maxJsonChars) {
    throw new Error('Workflow JSON exceeds the size limit');
  }
  return JSON.parse(raw) as unknown;
}

/** Parses an unknown value into an workflow definition, throwing on invalid input. */
export function parseWorkflowDefinition(value: unknown): WorkflowDefinition {
  return workflowDefinitionSchema.parse(value) as WorkflowDefinition;
}

/** Parses the persisted definitions file. */
export function parseWorkflowStore(value: unknown): WorkflowStore {
  return workflowStoreSchema.parse(value) as WorkflowStore;
}

/** Parses a serialized definitions file within the untrusted-JSON bounds. */
export function parseWorkflowStoreJson(raw: string): WorkflowStore {
  return parseWorkflowStore(parseBoundedJson(raw));
}

/** Parses a portable export envelope. */
export function parseWorkflowExport(value: unknown): WorkflowExport {
  return workflowExportSchema.parse(value) as WorkflowExport;
}

/** Parses a serialized portable export within the untrusted-JSON bounds. */
export function parseWorkflowExportJson(raw: string): WorkflowExport {
  return parseWorkflowExport(parseBoundedJson(raw));
}

/** Parses a library-operation id argument. */
export function parseWorkflowId(value: unknown): string {
  return workflowIdSchema.parse(value) as string;
}

/** Parses a duplicate-library argument. */
export function parseWorkflowDuplicateRequest(value: unknown): WorkflowDuplicateRequest {
  return workflowDuplicateRequestSchema.parse(value) as WorkflowDuplicateRequest;
}

/** Parses a start-run IPC request. */
export function parseWorkflowStartRequest(value: unknown): WorkflowStartRequest {
  return workflowStartRequestSchema.parse(value) as WorkflowStartRequest;
}

/** Parses a cancel-run IPC request. */
export function parseWorkflowCancelRequest(value: unknown): WorkflowCancelRequest {
  return workflowCancelRequestSchema.parse(value) as WorkflowCancelRequest;
}

/** True when an unknown value is a valid workflow definition. */
export function isWorkflowDefinition(value: unknown): value is WorkflowDefinition {
  return workflowDefinitionSchema.safeParse(value).success;
}
