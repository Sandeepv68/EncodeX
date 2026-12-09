import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { expectAppLog } from '../../../test-utils/crash-tripwire';
import { WorkflowStore, buildWorkflowExport } from '../store';
import { createWorkflowDefinition } from '../../../shared/workflows/defaults';
import { WORKFLOW_LIMITS, WORKFLOW_STORE } from '../../../shared/workflows/limits';
import { parseWorkflowExportJson } from '../../../shared/workflows/schema';

describe('WorkflowStore', () => {
  let userDataDir: string;
  let definitionsPath: string;
  let backupPath: string;

  beforeEach(() => {
    userDataDir = mkdtempSync(join(tmpdir(), 'encodex-workflow-store-'));
    definitionsPath = join(userDataDir, WORKFLOW_STORE.directory, WORKFLOW_STORE.filename);
    backupPath = `${definitionsPath}${WORKFLOW_STORE.backupSuffix}`;
  });

  afterEach(() => {
    rmSync(userDataDir, { recursive: true, force: true });
  });

  it('persists, updates, duplicates, and deletes definitions atomically', () => {
    const store = new WorkflowStore(userDataDir);
    expect(store.list()).toEqual([]);

    const first = store.save(createWorkflowDefinition('a', 'First', 1000));
    expect(existsSync(definitionsPath)).toBe(true);
    expect(store.list()).toEqual([first]);

    const updated = store.save({ ...first, name: 'Renamed', updatedAt: 2000 });
    expect(store.get('a')).toEqual(updated);
    expect(existsSync(backupPath)).toBe(true);

    const copy = store.duplicate({ id: 'a', name: 'Copy' });
    expect(copy).not.toBeNull();
    expect(copy?.id).not.toBe('a');
    expect(copy?.name).toBe('Copy');
    expect(store.list()).toHaveLength(2);

    expect(store.delete('a')).toBe(true);
    expect(store.delete('a')).toBe(false);
    expect(store.get('a')).toBeNull();
    expect(readdirSync(join(userDataDir, WORKFLOW_STORE.directory)).some((name) => name.endsWith('.tmp'))).toBe(false);
  });

  it('recovers the last valid snapshot from backup when the primary file is corrupt', () => {
    const store = new WorkflowStore(userDataDir);
    store.save(createWorkflowDefinition('a', 'Original', 1000));
    store.save(createWorkflowDefinition('b', 'Replacement', 2000));

    writeFileSync(definitionsPath, '{ not json', 'utf8');
    expectAppLog('warn', 'main/workflows/store');
    const recovered = new WorkflowStore(userDataDir).list();

    expect(recovered.map((definition) => definition.id)).toEqual(['a']);
    expect(JSON.parse(readFileSync(definitionsPath, 'utf8')).workflows[0].id).toBe('a');
  });

  it('returns an empty list when both snapshots are invalid', () => {
    const directory = join(userDataDir, WORKFLOW_STORE.directory);
    mkdirSync(directory, { recursive: true });
    writeFileSync(definitionsPath, '[]', 'utf8');
    writeFileSync(backupPath, '{', 'utf8');
    expectAppLog('warn', 'main/workflows/store');
    expectAppLog('warn', 'main/workflows/store');
    expect(new WorkflowStore(userDataDir).list()).toEqual([]);
    expect(readdirSync(directory)).toHaveLength(2);
  });

  it('rejects oversized strings and duplicate names over the length limit', () => {
    const store = new WorkflowStore(userDataDir);
    const tooLong = 'x'.repeat(WORKFLOW_LIMITS.maxNameLength + 1);
    expect(() => store.save(createWorkflowDefinition('a', tooLong, 1000))).toThrow();

    store.save(createWorkflowDefinition('a', 'Original', 1000));
    expect(() => store.duplicate({ id: 'a', name: tooLong })).toThrow();
  });

  it('builds an export envelope that parses back to the original definition', () => {
    const definition = createWorkflowDefinition('a', 'Portable', 1000);
    const envelope = buildWorkflowExport(definition, 2000);
    expect(parseWorkflowExportJson(JSON.stringify(envelope))).toEqual(envelope);
  });
});
