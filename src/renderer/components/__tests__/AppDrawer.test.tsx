import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import AppDrawer from '../AppDrawer';

vi.mock('../../hooks/useFeatureFlags', () => ({
  useFeatureFlag: (name: string, fallback = false) => {
    if (name === 'workflows_page') return (globalThis as any).__TEST_WORKFLOWS_ENABLED__ ?? fallback;
    return fallback;
  },
  useFeatureFlags: () => ({ workflows_page: (globalThis as any).__TEST_WORKFLOWS_ENABLED__ ?? true }),
}));
import { ColorModeProvider } from '../../ColorModeContext';
import { useConversionStore } from '../../stores/conversionStore';
import { useAudioExtractStore } from '../../stores/audioExtractStore';
import { useVideoCutStore } from '../../stores/videoCutStore';
import { useQueueStore } from '../../stores/queueStore';
import { useMuxQueueStore } from '../../stores/muxQueueStore';
import { useWorkflowStore } from '../../stores/workflowStore';
import { WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type { MuxQueueJob } from '../../../shared/types';
import { QUEUE_STATUS } from '../../../shared/media-options';

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location">{location.pathname}</span>;
}

function renderDrawer({
  isMobile = false,
  condensed = false,
  onNavigate = vi.fn() as unknown as () => void,
  onToggleCondense = vi.fn() as unknown as () => void,
  workflowsEnabled = true,
}: {
  isMobile?: boolean;
  condensed?: boolean;
  onNavigate?: () => void;
  onToggleCondense?: () => void;
  workflowsEnabled?: boolean;
} = {}) {
  (globalThis as any).__TEST_WORKFLOWS_ENABLED__ = workflowsEnabled;
  return render(
    <MemoryRouter initialEntries={['/convert']}>
      <ColorModeProvider>
        <AppDrawer isMobile={isMobile} condensed={condensed} onToggleCondense={onToggleCondense} onNavigate={onNavigate} />
        <LocationProbe />
      </ColorModeProvider>
    </MemoryRouter>,
  );
}

/**
 * Waits past MUI's tooltip enter delay so an assertion that no tooltip opened
 * actually proves it stayed closed, rather than just checking too early.
 * @returns {Promise<void>} Resolves once the delay has elapsed.
 */
function sleepPastTooltipDelay() {
  return new Promise((resolve) => setTimeout(resolve, 300));
}

/**
 * Matches a rule that targets the SVG inside a nav icon slot.
 */
const ICON_SVG_RULE = /MuiListItemIcon-root\s+svg$/;

/**
 * Matches a rule that only applies in a hover or keyboard-focus state.
 */
const PSEUDO_STATE = /:hover|:focus-visible/;

/**
 * All CSS text Emotion has injected into the document.
 * @returns {string} The concatenated stylesheet.
 */
function stylesheetText(): string {
  return Array.from(document.querySelectorAll('style'))
    .map((tag) => tag.textContent ?? '')
    .join('\n');
}

/**
 * Every top-level rule in a stylesheet, as its selector and its declarations.
 *
 * At-rule blocks (`@media`, `@keyframes`) are skipped rather than descended
 * into, so a rule that only applies inside a media query is not mistaken for
 * an unconditional one. `mediaRules` reads those blocks.
 * @param {string} css - The stylesheet to read.
 * @returns {{ selector: string; body: string }[]} The rules.
 */
function cssRules(css: string): { selector: string; body: string }[] {
  const rules: { selector: string; body: string }[] = [];
  let from = 0;

  for (;;) {
    const open = css.indexOf('{', from);
    if (open === -1) return rules;

    const close = matchingBrace(css, open);
    if (close === -1) return rules;

    const selector = css.slice(from, open).trim();
    if (!selector.startsWith('@')) rules.push({ selector, body: css.slice(open + 1, close) });

    from = close + 1;
  }
}

/**
 * The index of the brace closing the one at `open`.
 * @param {string} css - The stylesheet to read.
 * @param {number} open - The index of the opening brace.
 * @returns {number} The index of the matching close, or -1.
 */
function matchingBrace(css: string, open: number): number {
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/**
 * The rules inside every `@media` block matching a media query.
 * @param {string} css - The stylesheet to read.
 * @param {string} media - The media query text, e.g. `prefers-reduced-motion: reduce`.
 * @returns {{ selector: string; body: string }[]} The rules.
 */
function mediaRules(css: string, media: string): { selector: string; body: string }[] {
  const rules: { selector: string; body: string }[] = [];
  const marker = `@media (${media})`;
  let from = 0;

  for (;;) {
    const start = css.indexOf(marker, from);
    if (start === -1) return rules;

    const open = css.indexOf('{', start);
    if (open === -1) return rules;

    const close = matchingBrace(css, open);
    if (close === -1) return rules;

    rules.push(...cssRules(css.slice(open + 1, close)));
    from = close + 1;
  }
}

describe('AppDrawer', () => {
  beforeEach(() => {
    localStorage.clear();
    useConversionStore.getState().resetForm();
    useAudioExtractStore.getState().clearSelection();
    useVideoCutStore.getState().resetForm();
    useConversionStore.getState().setIsConverting(false);
    useVideoCutStore.getState().setIsCutting(false);
    useQueueStore.getState().setJobs([]);
    useMuxQueueStore.getState().setJobs([]);
    useWorkflowStore.setState({ runs: {} });
  });

  it('renders the nav items', () => {
    renderDrawer();
    expect(screen.queryByText('app.name')).not.toBeInTheDocument();
    expect(screen.getByText('nav.dashboard')).toBeInTheDocument();
    expect(screen.getByText('nav.convert')).toBeInTheDocument();
    expect(screen.getByText('nav.remux')).toBeInTheDocument();
    expect(screen.getByText('nav.demux')).toBeInTheDocument();
    expect(screen.getByText('nav.batchQueue')).toBeInTheDocument();
    expect(screen.getByText('nav.workflows')).toBeInTheDocument();
    expect(screen.getByText('nav.settings')).toBeInTheDocument();
  });

  it('hides the Workflows nav item when the feature flag is disabled', async () => {
    renderDrawer({ workflowsEnabled: false });
    await waitFor(() => {
      expect(screen.queryByText('nav.workflows')).not.toBeInTheDocument();
    });
  });

  it('hides the Logs nav item while the detached Logs window is open', () => {
    let notify: ((open: boolean) => void) | undefined;
    window.electronAPI.onLogsWindowState = vi.fn((cb: (open: boolean) => void) => {
      notify = cb;
      return () => {};
    });
    renderDrawer();
    expect(screen.getByText('nav.logs')).toBeInTheDocument();
    act(() => notify?.(true));
    expect(screen.queryByText('nav.logs')).not.toBeInTheDocument();
    act(() => notify?.(false));
    expect(screen.getByText('nav.logs')).toBeInTheDocument();
  });

  it('navigates to the clicked route', () => {
    renderDrawer();
    expect(screen.getByTestId('location')).toHaveTextContent('/convert');
    fireEvent.click(screen.getByText('nav.dashboard'));
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('calls onNavigate on mobile when a nav item is clicked', () => {
    const onNavigate = vi.fn();
    renderDrawer({ isMobile: true, onNavigate });
    fireEvent.click(screen.getByText('nav.logs'));
    expect(onNavigate).toHaveBeenCalledOnce();
  });

  it('does not call onNavigate on desktop', () => {
    const onNavigate = vi.fn();
    renderDrawer({ isMobile: false, onNavigate });
    fireEvent.click(screen.getByText('nav.logs'));
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('navigates to the settings page when its nav item is clicked', () => {
    renderDrawer();
    fireEvent.click(screen.getByText('nav.settings'));
    expect(screen.getByTestId('location')).toHaveTextContent('/settings');
  });

  it('shows a blip on the convert item while a conversion is in progress', () => {
    useConversionStore.getState().setIsConverting(true);
    renderDrawer();
    expect(screen.getByTestId('nav-convert-blip')).toBeInTheDocument();
  });

  it('hides the blip when no conversion is in progress', () => {
    renderDrawer();
    expect(screen.queryByTestId('nav-convert-blip')).not.toBeInTheDocument();
  });

  it('shows a blip on the video-cut item while a cut is in progress', () => {
    useVideoCutStore.getState().setIsCutting(true);
    renderDrawer();
    expect(screen.getByTestId('nav-video-cut-blip')).toBeInTheDocument();
  });

  it('hides the video-cut blip when no cut is in progress', () => {
    renderDrawer();
    expect(screen.queryByTestId('nav-video-cut-blip')).not.toBeInTheDocument();
  });

  it('counts only active (queued/running) jobs in the batch nav badge', () => {
    useQueueStore.getState().setJobs([
      {
        id: '1',
        input: 'in.mp4',
        output: 'out.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 50,
        createdAt: 1,
      },
      {
        id: '2',
        input: 'in2.mp4',
        output: 'out2.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.QUEUED,
        progress: 0,
        createdAt: 2,
      },
      {
        id: '3',
        input: 'in3.mp4',
        output: 'out3.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 3,
      },
    ]);
    renderDrawer();
    expect(screen.getByTestId('nav-batch-blip')).toHaveTextContent('2');
  });

  it('decrements the batch badge as jobs finish', () => {
    const running = {
      id: 'a',
      input: 'a.mp4',
      output: 'out-a.mp4',
      options: {},
      transcoder: 'FFMPEG' as const,
      status: QUEUE_STATUS.RUNNING,
      progress: 100,
      createdAt: 1,
    };
    const queuedB = {
      id: 'b',
      input: 'b.mp4',
      output: 'out-b.mp4',
      options: {},
      transcoder: 'FFMPEG' as const,
      status: QUEUE_STATUS.QUEUED,
      progress: 0,
      createdAt: 2,
    };
    const queuedC = {
      id: 'c',
      input: 'c.mp4',
      output: 'out-c.mp4',
      options: {},
      transcoder: 'FFMPEG' as const,
      status: QUEUE_STATUS.QUEUED,
      progress: 0,
      createdAt: 3,
    };
    useQueueStore.getState().setJobs([running, queuedB, queuedC]);
    renderDrawer();
    expect(screen.getByTestId('nav-batch-blip')).toHaveTextContent('3');
    act(() => {
      useQueueStore.getState().updateJob({ ...running, status: QUEUE_STATUS.DONE });
      useQueueStore.getState().updateJob({ ...queuedB, status: QUEUE_STATUS.RUNNING, progress: 0 });
    });
    expect(screen.getByTestId('nav-batch-blip')).toHaveTextContent('2');
    act(() => {
      useQueueStore.getState().updateJob({ ...queuedB, status: QUEUE_STATUS.DONE });
      useQueueStore.getState().updateJob({ ...queuedC, status: QUEUE_STATUS.RUNNING, progress: 0 });
    });
    expect(screen.getByTestId('nav-batch-blip')).toHaveTextContent('1');
    act(() => {
      useQueueStore.getState().updateJob({ ...queuedC, status: QUEUE_STATUS.DONE });
    });
    expect(screen.queryByTestId('nav-batch-blip')).not.toBeInTheDocument();
  });

  it('hides the batch count badge when only completed jobs remain', () => {
    useQueueStore.getState().setJobs([
      {
        id: '1',
        input: 'in.mp4',
        output: 'out.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 1,
      },
      {
        id: '2',
        input: 'in2.mp4',
        output: 'out2.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.ERROR,
        progress: 0,
        createdAt: 2,
      },
    ]);
    renderDrawer();
    expect(screen.queryByTestId('nav-batch-blip')).not.toBeInTheDocument();
  });

  it('hides the batch count badge when the queue is empty', () => {
    useQueueStore.getState().setJobs([]);
    renderDrawer();
    expect(screen.queryByTestId('nav-batch-blip')).not.toBeInTheDocument();
  });

  it('sums the general queue and the mux queue in the batch nav badge', () => {
    const muxJobs: MuxQueueJob[] = [
      {
        id: 'mux-1',
        kind: 'remux',
        input: 'in.mkv',
        output: 'out.mkv',
        targets: [{ output: 'out.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.QUEUED,
        progress: 0,
        createdAt: 1,
      },
      {
        id: 'mux-2',
        kind: 'demux',
        input: 'in2.mkv',
        output: 'out2',
        targets: [{ output: 'out2/a.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 10,
        createdAt: 2,
      },
      {
        id: 'mux-3',
        kind: 'remux',
        input: 'in3.mkv',
        output: 'out3.mkv',
        targets: [{ output: 'out3.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 3,
      },
    ];
    useQueueStore.getState().setJobs([
      {
        id: '1',
        input: 'in.mp4',
        output: 'out.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 50,
        createdAt: 1,
      },
    ]);
    useMuxQueueStore.getState().setJobs(muxJobs);
    renderDrawer();
    // One active general job plus two active mux jobs; the finished mux job is not counted.
    expect(screen.getByTestId('nav-batch-blip')).toHaveTextContent('3');
  });

  it('hides the batch count badge when only finished mux jobs remain', () => {
    useMuxQueueStore.getState().setJobs([
      {
        id: 'mux-1',
        kind: 'remux',
        input: 'in.mkv',
        output: 'out.mkv',
        targets: [{ output: 'out.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 1,
      },
    ]);
    renderDrawer();
    expect(screen.queryByTestId('nav-batch-blip')).not.toBeInTheDocument();
  });

  it('shows the condense button on desktop', () => {
    renderDrawer();
    expect(screen.getByTestId('drawer-condense-button')).toBeInTheDocument();
  });

  it('hides the condense button on mobile', () => {
    renderDrawer({ isMobile: true });
    expect(screen.queryByTestId('drawer-condense-button')).not.toBeInTheDocument();
  });

  it('calls onToggleCondense when the condense button is clicked', () => {
    const onToggleCondense = vi.fn();
    renderDrawer({ onToggleCondense });
    fireEvent.click(screen.getByTestId('drawer-condense-button'));
    expect(onToggleCondense).toHaveBeenCalledOnce();
  });

  it('hides the nav labels when condensed', () => {
    renderDrawer({ condensed: true });
    expect(screen.queryByText('nav.convert')).not.toBeInTheDocument();
    expect(screen.queryByText('nav.dashboard')).not.toBeInTheDocument();
  });

  it('shows a nav label tooltip for each row when condensed', async () => {
    renderDrawer({ condensed: true });
    fireEvent.mouseOver(screen.getByTestId('nav-item-dashboard'));
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('nav.dashboard');
  });

  it('does not show nav tooltips when the drawer is expanded', async () => {
    renderDrawer({ condensed: false });
    // MUI drives the tooltip's open state from a delayed timer, so the hover and
    // the wait past that delay have to be driven inside act() or the update
    // escapes the test's control.
    await act(async () => {
      fireEvent.mouseOver(screen.getByTestId('nav-item-dashboard'));
      await sleepPastTooltipDelay();
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('withholds the row tooltip while the job popover is open', async () => {
    useConversionStore.getState().setIsConverting(true);
    useConversionStore.getState().setInputFile('/in/video.mp4');
    useConversionStore.getState().setProgress({ percent: 42, time: '00:00:30', speed: '2.5x', eta: '12' });
    renderDrawer({ condensed: true });
    // The popover and the row tooltip both open and animate from timers, so each
    // interaction and the wait that follows it have to be driven inside act() or
    // the resulting updates escape the test's control.
    await act(async () => {
      fireEvent.focus(screen.getByTestId('nav-item-convert'));
    });
    expect(screen.getByTestId('nav-job-popover')).toBeInTheDocument();
    await act(async () => {
      fireEvent.mouseOver(screen.getByTestId('nav-item-convert'));
      await sleepPastTooltipDelay();
    });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('still navigates from the icon when condensed', () => {
    renderDrawer({ condensed: true });
    fireEvent.click(screen.getByTestId('nav-item-dashboard'));
    expect(screen.getByTestId('location')).toHaveTextContent('/');
  });

  it('shows the blip on the condensed convert item while a conversion is in progress', () => {
    useConversionStore.getState().setIsConverting(true);
    renderDrawer({ condensed: true });
    expect(screen.getByTestId('nav-convert-blip')).toBeInTheDocument();
  });

  it('shows the batch count badge on the condensed batch item', () => {
    useQueueStore.getState().setJobs([
      {
        id: '1',
        input: 'in.mp4',
        output: 'out.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 50,
        createdAt: 1,
      },
    ]);
    renderDrawer({ condensed: true });
    expect(screen.getByTestId('nav-batch-blip')).toHaveTextContent('1');
  });

  it('opens the convert job popover on hover of its blip with file name and progress', () => {
    useConversionStore.getState().setIsConverting(true);
    useConversionStore.getState().setInputFile('/in/video.mp4');
    useConversionStore.getState().setProgress({ percent: 42, time: '00:00:30', speed: '2.5x', eta: '12' });
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-convert-blip'));
    const popover = screen.getByTestId('nav-job-popover');
    expect(popover).toBeInTheDocument();
    expect(popover).toHaveTextContent('nav.convert');
    expect(popover).toHaveTextContent('Converting');
    expect(popover).toHaveTextContent('video.mp4');
    expect(within(popover).getByRole('progressbar')).toBeInTheDocument();
  });

  it('opens the workflow job popover on hover of its blip with status and progress', () => {
    useWorkflowStore.setState({
      runs: {
        'run-1': {
          runId: 'run-1',
          workflowId: 'auto-1',
          workflowName: 'Pipeline',
          status: WORKFLOW_RUN_STATUS.RUNNING,
          progress: 42,
          startedAt: 1,
          updatedAt: 2,
          nodeStatuses: {},
          events: [],
        },
      },
    });
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-workflows-blip'));
    const popover = screen.getByTestId('nav-job-popover');
    expect(popover).toBeInTheDocument();
    expect(popover).toHaveTextContent('nav.workflows');
    expect(popover).toHaveTextContent('Running workflow');
    expect(within(popover).getByRole('progressbar')).toBeInTheDocument();
  });

  it('does not open a popover on hover of a row without a live blip', () => {
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-item-dashboard'));
    expect(screen.queryByTestId('nav-job-popover')).not.toBeInTheDocument();
  });

  it('does not open a popover on hover of the full nav row while a blip is live', () => {
    useConversionStore.getState().setIsConverting(true);
    useConversionStore.getState().setInputFile('/in/video.mp4');
    useConversionStore.getState().setProgress({ percent: 42, time: '00:00:30', speed: '2.5x', eta: '12' });
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-item-convert'));
    expect(screen.queryByTestId('nav-job-popover')).not.toBeInTheDocument();
  });

  it('marks the convert popover as paused while the job is paused', () => {
    useConversionStore.getState().setIsConverting(true);
    useConversionStore.getState().setIsPaused(true);
    useConversionStore.getState().setInputFile('/in/video.mp4');
    useConversionStore.getState().setProgress({ percent: 20, time: '00:00:10', speed: '1x', eta: '50' });
    renderDrawer();
    fireEvent.focus(screen.getByTestId('nav-item-convert'));
    expect(screen.getByTestId('nav-job-popover')).toHaveTextContent('Paused');
  });

  it('opens the audio-extract popover on hover of its blip', () => {
    useAudioExtractStore.setState({
      isConverting: true,
      input: '/in/song.mp4',
      progress: { percent: 7, time: '00:00:05', speed: '3x', eta: '99' },
    });
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-audio-extract-blip'));
    const popover = screen.getByTestId('nav-job-popover');
    expect(popover).toHaveTextContent('nav.audio');
    expect(popover).toHaveTextContent('Extracting audio');
    expect(popover).toHaveTextContent('song.mp4');
    expect(within(popover).getByRole('progressbar')).toBeInTheDocument();
  });

  it('opens the video-cut popover on hover of its blip', () => {
    useVideoCutStore.getState().setIsCutting(true);
    useVideoCutStore.getState().setInput('/in/clip.mkv');
    useVideoCutStore.getState().setProgress({ percent: 63, time: '00:01:00', speed: '2x', eta: '8' });
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-video-cut-blip'));
    const popover = screen.getByTestId('nav-job-popover');
    expect(popover).toHaveTextContent('nav.cut');
    expect(popover).toHaveTextContent('Cutting video');
    expect(popover).toHaveTextContent('clip.mkv');
    expect(within(popover).getByRole('progressbar')).toBeInTheDocument();
  });

  it('shows the batch queue summary and running job progress in its popover', () => {
    useQueueStore.getState().setJobs([
      {
        id: 'job-1',
        input: '/in/run.mp4',
        output: '/out/run.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 55,
        createdAt: 1,
      },
      {
        id: 'job-2',
        input: '/in/queued.mp4',
        output: '/out/queued.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.QUEUED,
        progress: 0,
        createdAt: 2,
      },
      {
        id: 'job-3',
        input: '/in/done.mp4',
        output: '/out/done.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 3,
      },
    ]);
    useQueueStore.getState().updateProgress('job-1', { percent: 55, time: '00:00:20', fps: 30, speed: '3.0x', eta: '5', bitrate: '1500k' });
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-batch-blip'));
    const popover = screen.getByTestId('nav-job-popover');
    expect(popover).not.toHaveTextContent('nav.batchQueue');
    expect(popover).toHaveTextContent('1 queued, 1 running, 1 done, 0 failed');
    expect(popover).toHaveTextContent('run.mp4');
    expect(within(popover).getByRole('progressbar')).toBeInTheDocument();
    const pile = within(popover).getByTestId('nav-job-popover-pile');
    const pileThumbs = within(pile).getAllByTestId('nav-job-popover-pile-thumb');
    expect(pileThumbs).toHaveLength(1);
    expect(pileThumbs[0]).toHaveAttribute('title', 'queued.mp4');
  });

  it('shows both queue tabs and per-queue previews in the batch popover', () => {
    const muxJobs: MuxQueueJob[] = [
      {
        id: 'mux-running',
        kind: 'remux',
        input: '/in/mux-run.mkv',
        output: '/out/mux-run.mkv',
        targets: [{ output: '/out/mux-run.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 35,
        createdAt: 1,
      },
      {
        id: 'mux-queued',
        kind: 'demux',
        input: '/in/mux-queued.mkv',
        output: '/out/mux-queued',
        targets: [{ output: '/out/mux-queued/video.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.QUEUED,
        progress: 0,
        createdAt: 2,
      },
      {
        id: 'mux-done',
        kind: 'remux',
        input: '/in/mux-done.mkv',
        output: '/out/mux-done.mkv',
        targets: [{ output: '/out/mux-done.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 3,
      },
    ];
    useQueueStore.getState().setJobs([
      {
        id: 'general-running',
        input: '/in/general-run.mp4',
        output: '/out/general-run.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 60,
        createdAt: 1,
      },
      {
        id: 'general-queued',
        input: '/in/general-queued.mp4',
        output: '/out/general-queued.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.QUEUED,
        progress: 0,
        createdAt: 2,
      },
      {
        id: 'general-done',
        input: '/in/general-done.mp4',
        output: '/out/general-done.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 3,
      },
    ]);
    useMuxQueueStore.getState().setJobs(muxJobs);
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-batch-blip'));
    const popover = screen.getByTestId('nav-job-popover');
    expect(screen.getByTestId('nav-job-popover-tab-general')).toHaveTextContent('muxQueue.tabGeneral');
    expect(screen.getByTestId('nav-job-popover-tab-mux')).toHaveTextContent('muxQueue.tabMux');
    expect(screen.getByTestId('nav-job-popover-tab-count-general')).toHaveTextContent('3');
    expect(screen.getByTestId('nav-job-popover-tab-count-mux')).toHaveTextContent('3');
    expect(popover).toHaveTextContent('1 queued, 1 running, 1 done, 0 failed');
    expect(popover).toHaveTextContent('general-run.mp4');
    expect(popover).not.toHaveTextContent('mux-run.mkv');
    expect(popover).not.toHaveTextContent('nav.batchQueue');

    fireEvent.click(screen.getByTestId('nav-job-popover-tab-mux'));
    expect(popover).toHaveTextContent('mux-run.mkv');
    expect(popover).not.toHaveTextContent('general-run.mp4');
    const pile = within(popover).getByTestId('nav-job-popover-pile');
    expect(within(pile).getAllByTestId('nav-job-popover-pile-thumb')[0]).toHaveAttribute('title', 'mux-queued.mkv');
  });

  it('keeps the batch popover open when tabs are clicked after a nav row blurs', async () => {
    useQueueStore.getState().setJobs([
      {
        id: 'general-running',
        input: '/in/general-run.mp4',
        output: '/out/general-run.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 60,
        createdAt: 1,
      },
    ]);
    useMuxQueueStore.getState().setJobs([
      {
        id: 'mux-running',
        kind: 'remux',
        input: '/in/mux-run.mkv',
        output: '/out/mux-run.mkv',
        targets: [{ output: '/out/mux-run.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 35,
        createdAt: 1,
      },
    ]);
    renderDrawer();
    const navItem = screen.getByTestId('nav-item-batch');
    fireEvent.mouseEnter(screen.getByTestId('nav-batch-blip'));
    await act(async () => {
      fireEvent.blur(navItem);
      fireEvent.focus(screen.getByTestId('nav-job-popover-tab-mux'));
      fireEvent.click(screen.getByTestId('nav-job-popover-tab-mux'));
      await new Promise((resolve) => setTimeout(resolve, 250));
    });
    expect(screen.getByTestId('nav-job-popover')).toHaveTextContent('mux-run.mkv');
    expect(screen.getByTestId('nav-job-popover')).not.toHaveTextContent('general-run.mp4');
  });

  it('opens the mux queue tab by default when no general jobs are active', () => {
    useMuxQueueStore.getState().setJobs([
      {
        id: 'mux-running',
        kind: 'remux',
        input: '/in/mux-run.mkv',
        output: '/out/mux-run.mkv',
        targets: [{ output: '/out/mux-run.mkv', options: {} }],
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 25,
        createdAt: 1,
      },
    ]);
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-batch-blip'));
    expect(screen.getByTestId('nav-job-popover-tab-mux')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('nav-job-popover')).toHaveTextContent('mux-run.mkv');
  });

  it('does not open the batch popover when only finished jobs remain', () => {
    useQueueStore.getState().setJobs([
      {
        id: 'job-1',
        input: '/in/done.mp4',
        output: '/out/done.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 1,
      },
    ]);
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-item-batch'));
    expect(screen.queryByTestId('nav-job-popover')).not.toBeInTheDocument();
  });

  it('shows the next queued job (not the finished one) in the batch popover while nothing is running', () => {
    useQueueStore.getState().setJobs([
      {
        id: 'job-1',
        input: '/in/done.mp4',
        output: '/out/done.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 1,
      },
      {
        id: 'job-2',
        input: '/in/next.mp4',
        output: '/out/next.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.QUEUED,
        progress: 0,
        createdAt: 2,
      },
    ]);
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-batch-blip'));
    const popover = screen.getByTestId('nav-job-popover');
    expect(popover).toHaveTextContent('next.mp4');
    expect(popover).not.toHaveTextContent('done.mp4');
    expect(within(popover).getByRole('progressbar')).toBeInTheDocument();
  });

  it('switches the batch popover to the next running job when the current one finishes', () => {
    useQueueStore.getState().setJobs([
      {
        id: 'job-1',
        input: '/in/first.mp4',
        output: '/out/first.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 100,
        createdAt: 1,
      },
      {
        id: 'job-2',
        input: '/in/second.mp4',
        output: '/out/second.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.QUEUED,
        progress: 0,
        createdAt: 2,
      },
    ]);
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-batch-blip'));
    expect(screen.getByTestId('nav-job-popover')).toHaveTextContent('first.mp4');
    act(() => {
      useQueueStore.getState().updateJob({
        id: 'job-1',
        input: '/in/first.mp4',
        output: '/out/first.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.DONE,
        progress: 100,
        createdAt: 1,
      });
      useQueueStore.getState().updateJob({
        id: 'job-2',
        input: '/in/second.mp4',
        output: '/out/second.mp4',
        options: {},
        transcoder: 'FFMPEG',
        status: QUEUE_STATUS.RUNNING,
        progress: 0,
        createdAt: 2,
      });
    });
    const popover = screen.getByTestId('nav-job-popover');
    expect(popover).toHaveTextContent('second.mp4');
    expect(popover).not.toHaveTextContent('first.mp4');
  });

  it('closes the popover after the pointer leaves the nav row', async () => {
    useConversionStore.getState().setIsConverting(true);
    useConversionStore.getState().setInputFile('/in/video.mp4');
    useConversionStore.getState().setProgress({ percent: 50, time: '00:00:20', speed: '2x', eta: '10' });
    renderDrawer();
    fireEvent.mouseEnter(screen.getByTestId('nav-convert-blip'));
    expect(screen.getByTestId('nav-job-popover')).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId('nav-item-convert'));
    await waitFor(() => expect(screen.queryByTestId('nav-job-popover')).not.toBeInTheDocument(), { timeout: 1000 });
  });

  it('grows the nav icon on hover of its row', () => {
    renderDrawer();
    const rules = cssRules(stylesheetText());

    // The growth is a scale on the SVG inside the icon slot, so the row's
    // layout never reflows - the icon swells about its own centre.
    const growth = rules.filter((rule) => ICON_SVG_RULE.test(rule.selector) && PSEUDO_STATE.test(rule.selector));
    expect(growth.length).toBeGreaterThan(0);
    for (const rule of growth) {
      expect(rule.body).toMatch(/transform:\s*scale\(/);
    }

    // The base icon rule carries the transition that animates the growth.
    const base = rules.filter((rule) => ICON_SVG_RULE.test(rule.selector) && !PSEUDO_STATE.test(rule.selector));
    expect(base.length).toBeGreaterThan(0);
    for (const rule of base) {
      expect(rule.body).toMatch(/transition:\s*transform/);
    }
  });

  it('animates the nav icon growth and honours reduced motion', () => {
    renderDrawer();
    const css = stylesheetText();
    const rules = cssRules(css);

    // A springy easing curve gives the growth a lift rather than a flat zoom.
    const base = rules.filter((rule) => ICON_SVG_RULE.test(rule.selector) && !PSEUDO_STATE.test(rule.selector));
    expect(base.length).toBeGreaterThan(0);
    for (const rule of base) {
      expect(rule.body).toMatch(/transition:transform[^;]*cubic-bezier\(/);
    }

    // Reduced motion still removes the growth animation.
    const reduced = mediaRules(css, 'prefers-reduced-motion: reduce');
    expect(reduced.some((rule) => ICON_SVG_RULE.test(rule.selector) && /transition:\s*none/.test(rule.body))).toBe(true);
  });

  it('scrolls the nav list vertically without reserving scrollbar width', () => {
    renderDrawer();
    const rules = cssRules(stylesheetText());
    const navList = rules.find(
      (rule) => /overflow-x:\s*hidden/.test(rule.body) && /overflow-y:\s*auto/.test(rule.body) && /scrollbar-width:\s*none/.test(rule.body),
    );
    expect(navList).toBeDefined();
    expect(rules.some((rule) => rule.selector.includes('::-webkit-scrollbar') && /display:\s*none/.test(rule.body))).toBe(true);
  });

  it('shows a scroll affordance while more nav items are below', () => {
    renderDrawer();
    const navList = screen.getByTestId('nav-list');
    Object.defineProperty(navList, 'clientHeight', { configurable: true, value: 120 });
    Object.defineProperty(navList, 'scrollHeight', { configurable: true, value: 360 });
    navList.scrollTop = 0;

    fireEvent.scroll(navList);
    expect(screen.getByTestId('nav-scroll-hint')).toBeInTheDocument();

    navList.scrollTop = 240;
    fireEvent.scroll(navList);
    expect(screen.queryByTestId('nav-scroll-hint')).not.toBeInTheDocument();

    const css = stylesheetText();
    expect(css).toMatch(/@keyframes[^}]*translateY/);
    expect(css).toMatch(/animation:[^;]*1\.4s ease-in-out infinite/);
    const reduced = mediaRules(css, 'prefers-reduced-motion: reduce');
    expect(reduced.some((rule) => /animation:\s*none/.test(rule.body))).toBe(true);
  });
});
