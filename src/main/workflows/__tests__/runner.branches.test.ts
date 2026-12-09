import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EventEmitter } from 'events';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../../../shared/workflows/defaults';
import { expectAppLog } from '../../../test-utils/crash-tripwire';
import { WorkflowRunner, forwardWorkflowEvents } from '../runner';
import { resolveWorkflowOutputPath } from '../output-path';
import { WorkflowEventBus } from '../events';
import { IPC } from '../../../shared/ipc-channels';
import type { WorkflowDefinition, WorkflowProgressEvent, WorkflowRuntime } from '../../../shared/workflows/types';
import type { HistoryRecorderLike } from '../../../shared/history/types';
import type { ConversionProgress, TranscoderType } from '../../../shared/types';
import type { ITranscoder } from '../../transcoders/types';

class BranchTranscoder implements ITranscoder {
  static instances: BranchTranscoder[] = [];
  readonly emitter = new EventEmitter();
  readonly calls: Array<{ input: string; output: string }> = [];
  behavior: 'succeed' | 'cancel-after-resolve' | 'cancelled-error' = 'succeed';
  cancelCount = 0;
  constructor() {
    BranchTranscoder.instances.push(this);
  }
  convert(input: string, output: string): EventEmitter {
    this.calls.push({ input, output });
    queueMicrotask(() => {
      this.emitter.emit('progress', { percent: 25, time: '00:01' } as ConversionProgress);
      if (this.behavior === 'cancelled-error') {
        this.emitter.emit('error', Object.assign(new Error('cancelled'), { code: 'CANCELLED' }));
      } else {
        this.emitter.emit('end');
      }
    });
    return this.emitter;
  }
  cancel(): void {
    this.cancelCount += 1;
    if (this.behavior === 'cancel-after-resolve') this.emitter.emit('end');
    if (this.behavior === 'cancelled-error') {
      this.emitter.emit('error', Object.assign(new Error('cancelled'), { code: 'CANCELLED' }));
    }
  }
  pause(): void {}
  resume(): void {}
  getType(): string {
    return 'FFMPEG';
  }
  async getInfo(): Promise<never> {
    throw new Error('unused');
  }
}

class ThrowingEventBus extends WorkflowEventBus {
  constructor(private readonly shouldThrow: (event: WorkflowProgressEvent) => boolean) {
    super();
  }

  emitStatus(event: WorkflowProgressEvent): void {
    if (this.shouldThrow(event)) throw new Error('event bus crashed');
    super.emitStatus(event);
  }
}

function definition(inputPath = '/in.mov'): WorkflowDefinition {
  return createWorkflowDefinition('auto-branch', 'Branch', 1000, {
    graph: {
      nodes: [
        createWorkflowNode('in', 'input', { x: 0, y: 0 }, { data: { kind: 'input', path: inputPath } }),
        createWorkflowNode('op-1', 'transcode', { x: 1, y: 0 }, { data: { kind: 'transcode', options: { videoCodec: 'libx264' } } }),
        createWorkflowNode('op-2', 'transcode', { x: 2, y: 0 }, { data: { kind: 'transcode', options: { videoCodec: 'libx264' } } }),
        createWorkflowNode('out', 'output', { x: 3, y: 0 }, { data: { kind: 'output', path: '/final.mp4' } }),
      ],
      edges: [createWorkflowEdge('in', 'op-1'), createWorkflowEdge('op-1', 'op-2'), createWorkflowEdge('op-2', 'out')],
    },
  });
}

function statuses(events: WorkflowProgressEvent[], status: WorkflowProgressEvent['status']): WorkflowProgressEvent[] {
  return events.filter((event) => event.nodeId === '' && event.status === status);
}

function waitFor(predicate: () => boolean, timeoutMs = 2000): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      if (predicate()) return resolve();
      if (Date.now() - start > timeoutMs) return reject(new Error('timeout'));
      setTimeout(tick, 10);
    };
    tick();
  });
}

describe('workflow runner branch coverage', () => {
  let userDataDir: string;
  let bus: WorkflowEventBus;
  let events: WorkflowProgressEvent[];

  beforeEach(() => {
    userDataDir = mkdtempSync(join(tmpdir(), 'encodex-runner-branches-'));
    BranchTranscoder.instances = [];
    bus = new WorkflowEventBus();
    events = [];
    bus.on('status', (event: WorkflowProgressEvent) => events.push(event));
  });

  afterEach(() => {
    rmSync(userDataDir, { recursive: true, force: true });
  });

  function runner(
    options: { behavior?: BranchTranscoder['behavior']; factoryThrows?: boolean; historyRecorder?: HistoryRecorderLike } = {},
  ): WorkflowRunner {
    return new WorkflowRunner({
      userDataDir,
      eventBus: bus,
      historyRecorder: options.historyRecorder,
      checkBmfAvailability: () => ({ available: true, missing: [] }),
      transcoderFactory: (_type: TranscoderType) => {
        if (options.factoryThrows) throw new Error('factory crashed');
        const transcoder = new BranchTranscoder();
        transcoder.behavior = options.behavior ?? 'succeed';
        return transcoder;
      },
      runIdGenerator: () => 'run-branch',
    });
  }

  it('reports a missing input path as a run failure', async () => {
    expectAppLog('error', 'main/workflows/runner');
    const instance = runner();
    instance.start(definition(''));
    await waitFor(() => statuses(events, 'failed').length > 0);
    expect(statuses(events, 'failed')[0].error).toMatch(/input/i);
  });

  it('ignores cancellation before the first step and before execution starts', async () => {
    expectAppLog('warn', 'main/transcoders/bmf-availability');
    let early: WorkflowRunner | undefined;
    bus.on('status', (event: WorkflowProgressEvent) => {
      if (event.nodeId === '' && event.status === 'queued') early?.cancel('run-early');
    });
    early = new WorkflowRunner({
      userDataDir,
      eventBus: bus,
      transcoderFactory: () => new BranchTranscoder(),
      runIdGenerator: () => 'run-early',
    });
    early.start(definition());
    await waitFor(() => statuses(events, 'cancelled').length > 0);
    expect(BranchTranscoder.instances).toHaveLength(0);
  });

  it('cancels remaining steps when cancellation arrives during a step', async () => {
    const instance = runner({ behavior: 'cancel-after-resolve' });
    bus.on('status', (event: WorkflowProgressEvent) => {
      if (event.nodeId === 'op-1' && event.status === 'running') instance.cancel('run-branch');
    });

    instance.start(definition());
    await waitFor(() => statuses(events, 'cancelled').length > 0);

    expect(events.some((event) => event.nodeId === 'op-2' && event.status === 'cancelled')).toBe(true);
    expect(BranchTranscoder.instances[0].cancelCount).toBe(0);
  });

  it('treats cancellation error codes as cancellation rather than failure', async () => {
    const instance = runner({ behavior: 'cancelled-error' });
    instance.start(definition());
    await waitFor(() => statuses(events, 'cancelled').length > 0);
    expect(statuses(events, 'failed')).toHaveLength(0);
  });

  it('ignores node and run emissions after the run is terminal', () => {
    const instance = runner();
    const active = {
      runId: 'run-branch',
      workflowId: 'auto-branch',
      runDirectory: join(userDataDir, 'run-branch'),
      keepIntermediateFiles: false,
      cancelled: false,
      terminal: true,
    };
    const internals = instance as unknown as {
      emitNode: (run: typeof active, step: { nodeId: string; stageId?: string }, status: WorkflowProgressEvent['status']) => void;
      finishRun: (run: typeof active, status: WorkflowProgressEvent['status']) => void;
    };
    internals.emitNode(active, { nodeId: 'op-1' }, 'running');
    internals.finishRun(active, 'succeeded');
    expect(events).toHaveLength(0);
  });

  it('cleans up from cancelAll with no active runs', () => {
    expect(runner().cancelAll()).toBe(0);
  });

  it('logs unexpected crashes from the run bootstrap', async () => {
    expectAppLog('error', 'main/workflows/runner');
    const instance = runner({ factoryThrows: true });
    instance.start(definition());
    await waitFor(() => statuses(events, 'failed').length > 0);
  });

  it('forwards status, progress, and generic event payloads', () => {
    const send = (() => undefined) as (channel: string, ...args: unknown[]) => void;
    const sent: Array<[string, unknown]> = [];
    const forwarding = (channel: string, ...args: unknown[]) => {
      sent.push([channel, args[0]]);
      send(channel, ...args);
    };
    const instance = runner();
    forwardWorkflowEvents(instance, forwarding as never);
    const payload = { runId: 'r', workflowId: 'a', nodeId: 'n', status: 'running' as const };

    instance.events.emitStatus(payload);
    instance.events.emitProgress(payload);
    instance.events.emitEvent(payload);

    expect(sent.map(([channel]) => channel)).toEqual([
      IPC.WORKFLOW_STATUS,
      IPC.WORKFLOW_EVENT,
      IPC.WORKFLOW_PROGRESS,
      IPC.WORKFLOW_EVENT,
      IPC.WORKFLOW_EVENT,
      IPC.WORKFLOW_EVENT,
    ]);
  });

  it('rejects inline temp roots through runtime validation', () => {
    const runtime: WorkflowRuntime = { inputPath: '/in.mov', tempRoot: '..' };
    expect(() => runner().start(definition(), runtime)).toThrow(/temp root|relative directory/i);
  });

  it('resolves output conflicts according to the persisted policy', () => {
    const exists = (path: string) => path === '/out.mp4' || path === '/out-1.mp4';
    expect(resolveWorkflowOutputPath('/out.mp4', 'overwrite', exists)).toBe('/out.mp4');
    expect(resolveWorkflowOutputPath('/out.mp4', 'unique-suffix', exists)).toBe('/out-2.mp4');
    expect(resolveWorkflowOutputPath('/out.mp4', 'unique-suffix', (path) => path !== '/out.mp4')).toBe('/out.mp4');
    expect(resolveWorkflowOutputPath('/out', 'unique-suffix', (path) => path === '/out')).toBe('/out-1');
    expect(resolveWorkflowOutputPath(undefined, 'unique-suffix', exists)).toBeUndefined();
    expect(resolveWorkflowOutputPath('/out.mp4', 'prompt', () => false)).toBe('/out.mp4');
    expect(() => resolveWorkflowOutputPath('/out.mp4', 'prompt', exists)).toThrow(/already exists/);
    try {
      resolveWorkflowOutputPath('/out.mp4', 'prompt', exists);
    } catch (err) {
      expect(err).toMatchObject({ code: 'OUTPUT_EXISTS', detail: expect.stringContaining('prompt') });
    }
  });

  it('gives up on the unique-suffix policy once every candidate is taken', () => {
    // Every candidate name is taken, so the probe loop runs out of attempts.
    expect(() => resolveWorkflowOutputPath('/out.mp4', 'unique-suffix', () => true)).toThrow(/already exists/);
    try {
      resolveWorkflowOutputPath('/out.mp4', 'unique-suffix', () => true);
    } catch (err) {
      expect(err).toMatchObject({
        code: 'OUTPUT_EXISTS',
        detail: expect.stringContaining('could not find an available unique output file name'),
      });
    }
  });

  it('rewrites an existing final output to a unique suffix before running', async () => {
    const outputDirectory = join(userDataDir, 'exports');
    mkdirSync(outputDirectory, { recursive: true });
    const outputPath = join(outputDirectory, 'final.mp4');
    writeFileSync(outputPath, 'existing', 'utf8');
    const target = definition();
    target.graph.nodes.find((node) => node.id === 'out')!.data = { kind: 'output', path: outputPath };

    const instance = runner();
    instance.start(target);
    await waitFor(() => statuses(events, 'succeeded').length > 0);

    const finalCall = BranchTranscoder.instances.at(-1)?.calls.at(-1);
    expect(finalCall?.output).toBe(join(outputDirectory, 'final-1.mp4'));
    expect(existsSync(outputPath)).toBe(true);
  });

  it('refuses to overwrite when the policy is prompt', () => {
    const outputPath = join(userDataDir, 'prompt.mp4');
    writeFileSync(outputPath, 'existing', 'utf8');
    const target = definition();
    target.graph.nodes.find((node) => node.id === 'out')!.data = { kind: 'output', path: outputPath };
    target.settings.conflictPolicy = 'prompt';

    expect(() => runner().start(target)).toThrow(/already exists/);
  });

  it('creates missing output directories before the final step runs', async () => {
    const outputPath = join(userDataDir, 'fresh', 'nested', 'final.mp4');
    const target = definition();
    target.graph.nodes.find((node) => node.id === 'out')!.data = { kind: 'output', path: outputPath };

    const instance = runner();
    instance.start(target);
    await waitFor(() => statuses(events, 'succeeded').length > 0);

    expect(existsSync(join(userDataDir, 'fresh', 'nested'))).toBe(true);
    expect(BranchTranscoder.instances.at(-1)?.calls.at(-1)?.output).toBe(outputPath);
  });

  it('logs crashes thrown from the run bootstrap before the plan body', async () => {
    expectAppLog('error', 'main/workflows/runner');
    const crashBus = new ThrowingEventBus((event) => event.nodeId === '' && event.status === 'running');
    const instance = new WorkflowRunner({
      userDataDir,
      eventBus: crashBus,
      checkBmfAvailability: () => ({ available: true, missing: [] }),
      transcoderFactory: () => new BranchTranscoder(),
      runIdGenerator: () => 'run-crash',
    });
    const internals = instance as unknown as { activeRuns: Map<string, unknown> };

    instance.start(definition());
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(internals.activeRuns.size).toBe(0);
  });

  it('emits cancellation for the current and remaining steps at the loop boundary', async () => {
    const instance = runner();
    bus.on('status', (event: WorkflowProgressEvent) => {
      if (event.nodeId === '' && event.status === 'queued') {
        const active = (instance as unknown as { activeRuns: Map<string, { cancelled: boolean }> }).activeRuns.get('run-branch');
        if (!active) return;
        let reads = 0;
        Object.defineProperty(active, 'cancelled', {
          configurable: true,
          get: () => {
            reads += 1;
            return reads === 2;
          },
          set: () => undefined,
        });
      }
    });

    instance.start(definition());
    await waitFor(() => statuses(events, 'cancelled').some((event) => event.nodeId === ''));

    expect(events.filter((event) => event.status === 'cancelled').map((event) => event.nodeId)).toEqual(['op-1', 'op-2', '']);
    expect(BranchTranscoder.instances).toHaveLength(0);
  });

  it('records history with normalized status, error and metadata values', () => {
    const record = vi.fn().mockResolvedValue({ id: 'entry' });
    const instance = runner({ historyRecorder: { record } });
    const active = {
      runId: 'run-branch',
      workflowId: 'auto-branch',
      workflowName: 'Branch',
      inputPath: '/in.mov',
      outputPath: '/out.mp4',
      stepCount: 2,
      startedAt: 1000,
      runDirectory: join(userDataDir, 'run-branch'),
      keepIntermediateFiles: false,
      cancelled: false,
      terminal: false,
    };
    const internals = instance as unknown as {
      recordHistory: (run: typeof active, status: WorkflowProgressEvent['status'], extra: Partial<WorkflowProgressEvent>) => void;
    };

    internals.recordHistory(active, 'running', {});
    expect(record).not.toHaveBeenCalled();

    internals.recordHistory(active, 'succeeded', { outputPath: '/out-2.mp4' });
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        family: 'workflow',
        source: 'workflow',
        status: 'succeeded',
        inputs: ['/in.mov'],
        outputs: ['/out.mp4', '/out-2.mp4'],
        runId: 'run-branch',
        metadata: { workflowId: 'auto-branch', workflowName: 'Branch', steps: 2 },
      }),
    );

    const extra = (error: unknown): Partial<WorkflowProgressEvent> => ({ error }) as unknown as Partial<WorkflowProgressEvent>;
    record.mockClear();
    internals.recordHistory(active, 'failed', extra('plain error'));
    expect(record.mock.calls[0][0]).toMatchObject({ error: { message: 'plain error' } });

    record.mockClear();
    internals.recordHistory(active, 'failed', extra({ message: 'object error', code: 'E_FAIL' }));
    expect(record.mock.calls[0][0]).toMatchObject({ error: { message: 'object error', code: 'E_FAIL' } });

    record.mockClear();
    internals.recordHistory(active, 'failed', extra({ message: 42, code: 7 }));
    expect(record.mock.calls[0][0].error).toBeUndefined();

    record.mockClear();
    internals.recordHistory(active, 'cancelled', extra(42));
    expect(record.mock.calls[0][0].error).toBeUndefined();
  });

  it('logs a non-Error history recorder rejection', async () => {
    expectAppLog('warn', 'main/workflows/runner');
    const record = vi.fn().mockRejectedValue('record failed');
    const instance = runner({ historyRecorder: { record } });
    const active = {
      runId: 'run-branch',
      workflowId: 'auto-branch',
      startedAt: 1000,
      runDirectory: join(userDataDir, 'run-branch'),
      keepIntermediateFiles: false,
      cancelled: false,
      terminal: false,
    };
    const internals = instance as unknown as {
      recordHistory: (run: typeof active, status: WorkflowProgressEvent['status'], extra: Partial<WorkflowProgressEvent>) => void;
    };

    internals.recordHistory(active, 'failed', { error: 'boom' });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
});
