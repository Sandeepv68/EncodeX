/**
 * @fileoverview Durable, bounded JSON persistence for workflow definitions.
 */

import * as fs from 'fs';
import * as path from 'path';
import { Logger } from '../../shared/logger';
import { createError, ErrorCode, ERROR_MESSAGES } from '../../shared/errors';
import { LOG_WORKFLOW_STORE_CORRUPT, LOG_WORKFLOW_STORE_RECOVERED } from '../../shared/log-constants';
import { newWorkflowId } from '../../shared/workflows/defaults';
import { WORKFLOW_LIMITS, WORKFLOW_STORE as STORE_PATHS } from '../../shared/workflows/limits';
import { parseWorkflowDefinition, parseWorkflowStoreJson } from '../../shared/workflows/schema';
import type {
  WorkflowDefinition,
  WorkflowDuplicateRequest,
  WorkflowExport,
  WorkflowStore as WorkflowStoreData,
} from '../../shared/workflows/types';

const log = new Logger('main/workflows/store');

let tempSequence = 0;

function emptyStore(): WorkflowStoreData {
  return { version: 1, workflows: [] };
}

function describeError(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** Builds the portable export envelope for a persisted definition. */
export function buildWorkflowExport(definition: WorkflowDefinition, exportedAt: number = Date.now()): WorkflowExport {
  return { format: 'workflow', version: 1, exportedAt, workflow: definition };
}

/**
 * Reads and writes `userData/workflows/definitions.json` atomically.
 * A valid `.bak` file is used when the primary file is missing or corrupt.
 */
export class WorkflowStore {
  private readonly directory: string;
  private readonly filePath: string;
  private readonly backupPath: string;

  constructor(userDataDir: string) {
    this.directory = path.join(userDataDir, STORE_PATHS.directory);
    this.filePath = path.join(this.directory, STORE_PATHS.filename);
    this.backupPath = `${this.filePath}${STORE_PATHS.backupSuffix}`;
  }

  /** Returns every persisted definition, or an empty list when none can be read. */
  list(): WorkflowDefinition[] {
    return this.load().workflows;
  }

  /** Returns the definition with the given id, or null when absent. */
  get(id: string): WorkflowDefinition | null {
    return this.load().workflows.find((definition) => definition.id === id) ?? null;
  }

  /** Validates and persists a definition, replacing any entry with the same id. */
  save(definition: WorkflowDefinition): WorkflowDefinition {
    const parsed = parseWorkflowDefinition(definition);
    const store = this.load();
    const index = store.workflows.findIndex((entry) => entry.id === parsed.id);
    if (index === -1) store.workflows.push(parsed);
    else store.workflows[index] = parsed;
    this.writeStore(store);
    return parsed;
  }

  /** Removes the given id and reports whether a definition was deleted. */
  delete(id: string): boolean {
    const store = this.load();
    const next = store.workflows.filter((definition) => definition.id !== id);
    if (next.length === store.workflows.length) return false;
    this.writeStore({ version: 1, workflows: next });
    return true;
  }

  /** Creates a fresh copy of a definition with a new id and timestamp. */
  duplicate(request: WorkflowDuplicateRequest): WorkflowDefinition | null {
    const source = this.get(request.id);
    if (!source) return null;
    const name = request.name ?? `${source.name}${STORE_PATHS.duplicateNameSuffix}`;
    if (name.length > WORKFLOW_LIMITS.maxNameLength) {
      throw createError(ErrorCode.INVALID_FORMAT, ERROR_MESSAGES.INVALID_FORMAT, 'duplicated workflow name exceeds the length limit');
    }
    const now = Date.now();
    const copy: WorkflowDefinition = {
      ...source,
      id: newWorkflowId(),
      name,
      createdAt: now,
      updatedAt: now,
      graph: {
        nodes: source.graph.nodes.map((node) => ({ ...node, position: { ...node.position }, data: { ...node.data } })),
        edges: source.graph.edges.map((edge) => ({ ...edge })),
      },
      settings: { ...source.settings },
    };
    return this.save(copy);
  }

  /** Persists a previously validated portable export. */
  importDefinition(workflow: WorkflowDefinition): WorkflowDefinition {
    return this.save(workflow);
  }

  private load(): WorkflowStoreData {
    const primary = this.readCandidate(this.filePath);
    if (primary) return primary;
    const backup = this.readCandidate(this.backupPath);
    if (!backup) return emptyStore();
    try {
      this.writeAtomic(this.filePath, JSON.stringify(backup, null, 2), false);
      log.info(LOG_WORKFLOW_STORE_RECOVERED);
    } catch (err) {
      log.warn(LOG_WORKFLOW_STORE_CORRUPT, describeError(err));
    }
    return backup;
  }

  private readCandidate(filePath: string): WorkflowStoreData | null {
    try {
      const fd = fs.openSync(filePath, 'r');
      try {
        const stat = fs.fstatSync(fd);
        if (!stat.isFile() || stat.size > WORKFLOW_LIMITS.maxFileBytes) {
          throw new Error('workflow definitions file is not a bounded regular file');
        }
        const buffer = Buffer.alloc(stat.size);
        let offset = 0;
        while (offset < buffer.length) {
          const bytesRead = fs.readSync(fd, buffer, offset, buffer.length - offset, offset);
          if (bytesRead === 0) break;
          offset += bytesRead;
        }
        return parseWorkflowStoreJson(buffer.subarray(0, offset).toString('utf8'));
      } finally {
        fs.closeSync(fd);
      }
    } catch (err) {
      if (err instanceof Error && 'code' in err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) return null;
      log.warn(LOG_WORKFLOW_STORE_CORRUPT, filePath, describeError(err));
      return null;
    }
  }

  private writeStore(store: WorkflowStoreData): void {
    const raw = JSON.stringify(store, null, 2);
    if (raw.length > WORKFLOW_LIMITS.maxJsonChars) {
      throw createError(ErrorCode.INVALID_FORMAT, ERROR_MESSAGES.INVALID_FORMAT, 'workflow definitions exceed the size limit');
    }
    this.writeAtomic(this.filePath, raw, true);
  }

  private writeAtomic(filePath: string, raw: string, backupExisting: boolean): void {
    fs.mkdirSync(this.directory, { recursive: true });
    tempSequence += 1;
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.${tempSequence}.tmp`;
    try {
      fs.writeFileSync(tempPath, raw, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
      if (backupExisting && fs.existsSync(filePath)) {
        fs.rmSync(this.backupPath, { force: true });
        fs.renameSync(filePath, this.backupPath);
      }
      fs.renameSync(tempPath, filePath);
    } finally {
      fs.rmSync(tempPath, { force: true });
    }
  }
}
