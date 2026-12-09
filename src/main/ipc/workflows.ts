/**
 * @fileoverview IPC handlers for the workflow definition library and runtime.
 *
 * Library mutations are validated with shared workflow schemas and persisted
 * through {@link WorkflowStore}. Runtime handlers start/cancel runs through a
 * process-wide {@link WorkflowRunner} and forward runner events to IPC push channels.
 */

import { BrowserWindow, app, dialog, ipcMain } from 'electron';
import { closeSync, fstatSync, openSync, readSync, writeFileSync } from 'fs';
import { formatError, invalidWorkflowFileError } from '../../shared/errors';
import {
  LOG_WORKFLOW_HANDLER_FAILED,
  LOG_IPC_WORKFLOW_CANCEL,
  LOG_IPC_WORKFLOW_DELETE,
  LOG_IPC_WORKFLOW_DUPLICATE,
  LOG_IPC_WORKFLOW_EXPORT,
  LOG_IPC_WORKFLOW_GET,
  LOG_IPC_WORKFLOW_IMPORT,
  LOG_IPC_WORKFLOW_LIST,
  LOG_IPC_WORKFLOW_SAVE,
  LOG_IPC_WORKFLOW_START,
} from '../../shared/log-constants';
import { IPC } from '../../shared/ipc-channels';
import { Logger } from '../../shared/logger';
import { WORKFLOW_LIMITS, WORKFLOW_STORE } from '../../shared/workflows/limits';
import {
  parseWorkflowCancelRequest,
  parseWorkflowDefinition,
  parseWorkflowDuplicateRequest,
  parseWorkflowExportJson,
  parseWorkflowId,
  parseWorkflowStartRequest,
} from '../../shared/workflows/schema';
import { WorkflowStore, buildWorkflowExport } from '../workflows/store';
import { WorkflowRunner, forwardWorkflowEvents } from '../workflows';
import type { HistoryRecorderLike } from '../../shared/history/types';
import type { IpcSender } from './types';

const log = new Logger('main/ipc/workflows');

let store: WorkflowStore | null = null;
let runner: WorkflowRunner | null = null;
let runnerHistoryRecorder: HistoryRecorderLike | undefined;

/** Returns the process-wide workflow store, created on first use. */
export function getWorkflowStore(): WorkflowStore {
  store ??= new WorkflowStore(app.getPath('userData'));
  return store;
}

/** Clears the cached store; intended for isolated tests. */
export function resetWorkflowStore(): void {
  store = null;
}

/** Returns the process-wide workflow runner, created on first use. */
export function getWorkflowRunner(): WorkflowRunner {
  if (!runner) {
    runner = new WorkflowRunner({ userDataDir: app.getPath('userData'), historyRecorder: runnerHistoryRecorder });
  }
  return runner;
}

/** Clears the cached runner; intended for isolated tests. */
export function resetWorkflowRunner(): void {
  runner = null;
}

async function guarded<T>(channel: string, run: () => T | Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    log.error(LOG_WORKFLOW_HANDLER_FAILED, channel, err);
    throw formatError(err);
  }
}

function safeExportName(name: string): string {
  const base = name
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 80);
  return `${base || 'workflow'}.json`;
}

function readBoundedImportFile(filePath: string): string {
  const fd = openSync(filePath, 'r');
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > WORKFLOW_LIMITS.maxFileBytes) {
      throw new Error('not a bounded regular file');
    }
    const buffer = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < buffer.length) {
      const bytesRead = readSync(fd, buffer, offset, buffer.length - offset, offset);
      if (bytesRead === 0) break;
      offset += bytesRead;
    }
    return buffer.subarray(0, offset).toString('utf8');
  } finally {
    closeSync(fd);
  }
}

/** Registers workflow library and runtime handlers. */
export function registerWorkflowHandlers(win: BrowserWindow, send: IpcSender, historyRecorder?: HistoryRecorderLike): void {
  runnerHistoryRecorder = historyRecorder;
  const workflowRunner = getWorkflowRunner();
  forwardWorkflowEvents(workflowRunner, send);

  ipcMain.handle(IPC.WORKFLOW_LIST, async () =>
    guarded(IPC.WORKFLOW_LIST, () => {
      log.info(LOG_IPC_WORKFLOW_LIST);
      return getWorkflowStore().list();
    }),
  );

  ipcMain.handle(IPC.WORKFLOW_GET, async (_event, id: unknown) =>
    guarded(IPC.WORKFLOW_GET, () => {
      log.info(LOG_IPC_WORKFLOW_GET);
      return getWorkflowStore().get(parseWorkflowId(id));
    }),
  );

  ipcMain.handle(IPC.WORKFLOW_SAVE, async (_event, definition: unknown) =>
    guarded(IPC.WORKFLOW_SAVE, () => {
      log.info(LOG_IPC_WORKFLOW_SAVE);
      return getWorkflowStore().save(parseWorkflowDefinition(definition));
    }),
  );

  ipcMain.handle(IPC.WORKFLOW_DELETE, async (_event, id: unknown) =>
    guarded(IPC.WORKFLOW_DELETE, () => {
      log.info(LOG_IPC_WORKFLOW_DELETE);
      return getWorkflowStore().delete(parseWorkflowId(id));
    }),
  );

  ipcMain.handle(IPC.WORKFLOW_DUPLICATE, async (_event, request: unknown) =>
    guarded(IPC.WORKFLOW_DUPLICATE, () => {
      log.info(LOG_IPC_WORKFLOW_DUPLICATE);
      return getWorkflowStore().duplicate(parseWorkflowDuplicateRequest(request));
    }),
  );

  ipcMain.handle(IPC.WORKFLOW_IMPORT, async () =>
    guarded(IPC.WORKFLOW_IMPORT, async () => {
      log.info(LOG_IPC_WORKFLOW_IMPORT);
      const result = await dialog.showOpenDialog(win, {
        properties: ['openFile'],
        filters: [{ name: WORKFLOW_STORE.dialogFilterName, extensions: ['json'] }],
      });
      if (result.canceled || result.filePaths.length === 0) return null;
      const filePath = result.filePaths[0];
      try {
        const envelope = parseWorkflowExportJson(readBoundedImportFile(filePath));
        return getWorkflowStore().importDefinition(envelope.workflow);
      } catch (err) {
        throw invalidWorkflowFileError(err instanceof Error ? err.message : String(err));
      }
    }),
  );

  ipcMain.handle(IPC.WORKFLOW_EXPORT, async (_event, id: unknown) =>
    guarded(IPC.WORKFLOW_EXPORT, async () => {
      log.info(LOG_IPC_WORKFLOW_EXPORT);
      const definition = getWorkflowStore().get(parseWorkflowId(id));
      if (!definition) return null;
      const result = await dialog.showSaveDialog(win, {
        title: 'Export Workflow',
        defaultPath: safeExportName(definition.name),
        filters: [{ name: WORKFLOW_STORE.dialogFilterName, extensions: ['json'] }],
      });
      if (result.canceled || !result.filePath) return null;
      const envelope = buildWorkflowExport(definition);
      writeFileSync(result.filePath, JSON.stringify(envelope, null, 2), 'utf8');
      return result.filePath;
    }),
  );

  ipcMain.handle(IPC.WORKFLOW_START, async (_event, request: unknown) =>
    guarded(IPC.WORKFLOW_START, () => {
      log.info(LOG_IPC_WORKFLOW_START);
      const parsed = parseWorkflowStartRequest(request);
      return workflowRunner.start(parsed.definition, parsed.runtime);
    }),
  );

  ipcMain.handle(IPC.WORKFLOW_CANCEL, async (_event, request: unknown) =>
    guarded(IPC.WORKFLOW_CANCEL, () => {
      log.info(LOG_IPC_WORKFLOW_CANCEL);
      const parsed = parseWorkflowCancelRequest(request);
      return workflowRunner.cancel(parsed.runId);
    }),
  );
}
