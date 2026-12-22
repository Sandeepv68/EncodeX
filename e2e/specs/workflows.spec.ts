import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import type { Page } from 'playwright';
import { launchApp, closeApp, ensureLiveSession, reloadSession, type AppSession } from '../fixtures/app';
import { mockApi, emitWorkflowProgress } from '../mocks/control';
import type { WorkflowDefinition } from '../../src/shared/workflows/types';

const IS_E2E = process.env.E2E === 'true' || !!process.env.CI;
const INPUT = '/media/e2e-input.mp4';
const OUTPUT = '/media/e2e-output.mp4';

function makeDefinition(id: string, name: string, backend: 'FFMPEG' | 'BMF'): WorkflowDefinition {
  return {
    id,
    name,
    version: 1,
    createdAt: 1,
    updatedAt: 1,
    settings: {
      defaultBackend: 'FFMPEG',
      tempDirectoryMode: 'app-data',
      keepIntermediateFiles: false,
      conflictPolicy: 'unique-suffix',
    },
    graph: {
      nodes: [
        {
          id: 'input-1',
          kind: 'input',
          label: 'Input',
          position: { x: 0, y: 0 },
          data: { kind: 'input', path: INPUT, mediaKind: 'video' },
        },
        {
          id: 'transcode-1',
          kind: 'transcode',
          label: 'Transcode',
          position: { x: 1, y: 0 },
          data: { kind: 'transcode', backend, options: {} },
        },
        { id: 'output-1', kind: 'output', label: 'Output', position: { x: 2, y: 0 }, data: { kind: 'output', path: OUTPUT } },
      ],
      edges: [
        { id: 'input-1->transcode-1', source: 'input-1', target: 'transcode-1' },
        { id: 'transcode-1->output-1', source: 'transcode-1', target: 'output-1' },
      ],
    },
  };
}

async function gotoWorkflows(page: Page): Promise<void> {
  const nav = page.locator('[data-testid="nav-item-workflows"]');
  await nav.waitFor({ timeout: 15_000 });
  await nav.click();
  await page.waitForFunction(() => window.location.hash.startsWith('#/workflows'), null, { timeout: 15_000 });
  await page.getByTestId('workflow-canvas').waitFor({ timeout: 15_000 });
}

async function openDefinition(page: Page, id: string): Promise<void> {
  await page.getByTestId('workflow-open-library').click();
  await page.getByTestId(`workflow-library-open-${id}`).click();
  await page.getByTestId('workflow-canvas').waitFor({ state: 'visible', timeout: 15_000 });
}

describe.runIf(IS_E2E)('Workflows', () => {
  let session: AppSession;

  beforeAll(async () => {
    session = await launchApp({ mock: true });
  }, 60_000);

  afterAll(async () => {
    await closeApp(session.app, session.userDataDir);
  });

  beforeEach(async () => {
    session = await ensureLiveSession(session);
    session = await reloadSession(session);
    await mockApi.reset(session.page);
    await mockApi.setBmfStatus(session.page, { available: true, missing: [] });
    await mockApi.setWorkflows(session.page, []);
  });

  it('builds an workflow, saves it, and reopens it from the library', async () => {
    await gotoWorkflows(session.page);

    await session.page.getByTestId('workflow-palette-input').click();
    await expect.poll(() => session.page.locator('[data-testid^="workflow-canvas-node-"]').count()).toBe(1);
    await session.page.getByTestId('workflow-palette-output').click();
    await expect.poll(() => session.page.locator('[data-testid^="workflow-canvas-node-"]').count()).toBe(2);
    await session.page.getByTestId('workflow-save').click();
    await session.page.getByTestId('workflow-save-name').fill('E2E Built');
    await session.page.getByTestId('workflow-save-confirm').click();

    await expect.poll(async () => (await mockApi.get(session.page)).workflows.map((definition) => definition.name)).toEqual(['E2E Built']);
    const saved = (await mockApi.get(session.page)).workflows[0];
    await openDefinition(session.page, saved.id);
    await session.page.getByTestId('workflow-save').click();
    await expect.poll(() => session.page.getByTestId('workflow-save-name').inputValue()).toBe('E2E Built');
    await session.page.getByTestId('workflow-save-cancel').click();
  });

  it('reruns an workflow and announces live progress', async () => {
    await mockApi.setWorkflows(session.page, [makeDefinition('seed', 'Seeded Run', 'FFMPEG')]);
    await gotoWorkflows(session.page);
    await openDefinition(session.page, 'seed');
    await session.page.getByTestId('workflow-save').click();
    await expect.poll(() => session.page.getByTestId('workflow-save-name').inputValue()).toBe('Seeded Run');
    await session.page.getByTestId('workflow-save-cancel').click();

    await mockApi.setWorkflowStartRunId(session.page, 'run-e2e');
    await session.page.getByTestId('workflow-run').click();
    // The run shows up in the console's run history as soon as it is queued.
    await expect.poll(() => session.page.getByTestId('workflow-run-history').textContent()).toContain('run-e2e');

    await emitWorkflowProgress(session.page, {
      runId: 'run-e2e',
      workflowId: 'seed',
      nodeId: 'transcode-1',
      status: 'running',
      progress: 50,
      message: 'halfway',
    });
    // The console records the event, and the canvas marks the node as running.
    await expect.poll(() => session.page.getByTestId('workflow-event-0').textContent()).toContain('halfway');
    await expect.poll(() => session.page.getByTestId('workflow-canvas-node-transcode-1').textContent()).toContain('Running');

    await session.page.getByTestId('workflow-rerun').click();
    await expect.poll(async () => (await mockApi.getWorkflowStartCalls(session.page)).length).toBe(2);
  });

  it('blocks a run when the BMF backend is unavailable', async () => {
    await mockApi.setBmfStatus(session.page, { available: false, missing: ['bmf_ffmpeg', 'bmf_ffprobe'] });
    await mockApi.setWorkflows(session.page, [makeDefinition('bmf', 'BMF Needed', 'BMF')]);
    await gotoWorkflows(session.page);
    await openDefinition(session.page, 'bmf');

    await session.page.getByTestId('workflow-run').click();
    await expect.poll(() => session.page.getByTestId('workflow-issue-backend_unavailable').isVisible()).toBe(true);
    await expect.poll(async () => (await mockApi.getWorkflowStartCalls(session.page)).length).toBe(0);
  });
});
