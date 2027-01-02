import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { useErrorStore } from '../stores/errorStore';
import { useLogStore } from '../stores/logStore';
import { useAuditStore } from '../stores/auditStore';
import { useToastStore } from '../stores/toastStore';
import { useAudioExtractStore } from '../stores/audioExtractStore';
import { useVideoCutStore } from '../stores/videoCutStore';
import { useTermsStore } from '../stores/termsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { DRAWER_CONDENSED_STORAGE_KEY, DEFAULT_DRAWER_CONDENSED } from '../../shared/constants';
import { stubScrollIntoView } from '../../test-utils/page-render';
import type { LogEntry } from '../../shared/types';
import type { AuditEntry } from '../../shared/audit';
import { recordAnalyticsEvent } from '../../shared/analytics/AnalyticsService';
import { expectCrash } from '../../test-utils/crash-tripwire';
import { resetFeatureFlagsForTests } from '../hooks/useFeatureFlags';

vi.mock('../../shared/analytics/AnalyticsService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../shared/analytics/AnalyticsService')>();
  return { ...actual, recordAnalyticsEvent: vi.fn() };
});

const recordAnalyticsEventMock = vi.mocked(recordAnalyticsEvent);
const onLogMessageMock = vi.mocked(window.electronAPI.onLogMessage);
const onAuditEntryMock = vi.mocked(window.electronAPI.onAuditEntry);

function renderApp(initialEntries = ['/']) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
    </MemoryRouter>,
  );
}

function styleFor(element: HTMLElement): string {
  const classes = element.className.split(/\s+/).filter(Boolean);
  const css = Array.from(document.querySelectorAll('style'))
    .map((tag) => tag.textContent ?? '')
    .join('\n');
  return css
    .split('}')
    .filter((rule) => classes.some((name) => rule.includes(`.${name}`)))
    .join('\n');
}

function createMatchMedia(matches: boolean) {
  return (query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  });
}

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    useSettingsStore.setState({ drawerCondensed: DEFAULT_DRAWER_CONDENSED });
    useErrorStore.setState({ currentError: null, errorHistory: [] });
    useLogStore.setState({ entries: [] });
    useAuditStore.setState({ entries: [] });
    useToastStore.setState({ toasts: [] });
    useAudioExtractStore.setState({ isConverting: false });
    useVideoCutStore.getState().setIsCutting(false);
    useTermsStore.setState({ requiresAcceptance: false, dialogOpen: false });
  });

  it('renders the dashboard on the initial route', async () => {
    renderApp();
    expect(screen.queryByText('app.name')).not.toBeInTheDocument();
    expect(await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 })).toBeInTheDocument();
  });

  it('records page views for the initial route and navigation', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    expect(recordAnalyticsEventMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'page_viewed', props: { path: '/' } }));

    fireEvent.click(screen.getByTestId('nav-item-convert'));
    expect(await screen.findByText('convert.title', {}, { timeout: 20000 })).toBeInTheDocument();
    expect(recordAnalyticsEventMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'page_viewed', props: { path: '/convert' } }));
  }, 30000);

  it('renders the footer with the app name and version', async () => {
    renderApp();
    expect(await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.getByText(/footer.version/)).toBeInTheDocument();
    expect(screen.getByText('footer.poweredBy')).toBeInTheDocument();
  });

  it('drops the app chrome in the detached Logs window and reads the shared stream', async () => {
    window.history.replaceState({}, '', '/?detached=1');
    try {
      renderApp(['/logs']);
      expect(screen.queryByText(/footer.version/)).not.toBeInTheDocument();
      expect(window.electronAPI.logsGetHistory).toHaveBeenCalled();
      expect(window.electronAPI.onLogMessage).toHaveBeenCalled();
    } finally {
      window.history.replaceState({}, '', '/');
    }
  });

  it('hides the mobile menu button in the detached Logs window', async () => {
    vi.stubGlobal('matchMedia', createMatchMedia(true));
    const restoreScrollIntoView = stubScrollIntoView();
    window.history.replaceState({}, '', '/?detached=1');
    try {
      renderApp(['/logs']);
      await screen.findByPlaceholderText('logs.searchPlaceholder', {}, { timeout: 10000 });
      expect(screen.queryByTestId('mobile-menu-button')).not.toBeInTheDocument();
    } finally {
      restoreScrollIntoView();
      window.history.replaceState({}, '', '/');
    }
  });

  it('disables page scroll on the Logs route', async () => {
    const restoreScrollIntoView = stubScrollIntoView();
    try {
      renderApp(['/logs']);
      await screen.findByTestId('logs-body', {}, { timeout: 10000 });
      const main = document.querySelector('main') as HTMLElement;
      expect(styleFor(main)).toMatch(/overflow:\s*hidden/);
    } finally {
      restoreScrollIntoView();
    }
  });

  it('navigates to the batch page when a queue notification is clicked', async () => {
    const original = window.electronAPI.onNotificationClicked;
    let click: ((payload: { target?: string }) => void) | undefined;
    Object.assign(window.electronAPI, {
      onNotificationClicked: vi.fn((cb: (payload: { target?: string }) => void) => {
        click = cb;
        return () => {};
      }),
    });
    try {
      renderApp();
      await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
      act(() => click?.({ target: 'queue' }));
      expect(await screen.findByText('batchQueue.title', {}, { timeout: 20000 })).toBeInTheDocument();
    } finally {
      Object.assign(window.electronAPI, { onNotificationClicked: original });
    }
  }, 30000);

  it('navigates to the batch page when a mux notification is clicked', async () => {
    const original = window.electronAPI.onNotificationClicked;
    let click: ((payload: { target?: string }) => void) | undefined;
    Object.assign(window.electronAPI, {
      onNotificationClicked: vi.fn((cb: (payload: { target?: string }) => void) => {
        click = cb;
        return () => {};
      }),
    });
    try {
      renderApp();
      await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
      act(() => click?.({ target: 'mux' }));
      expect(await screen.findByText('batchQueue.title', {}, { timeout: 20000 })).toBeInTheDocument();
    } finally {
      Object.assign(window.electronAPI, { onNotificationClicked: original });
    }
  }, 30000);

  it('stays on the current page when the notification carries another target', async () => {
    const original = window.electronAPI.onNotificationClicked;
    let click: ((payload: { target?: string }) => void) | undefined;
    Object.assign(window.electronAPI, {
      onNotificationClicked: vi.fn((cb: (payload: { target?: string }) => void) => {
        click = cb;
        return () => {};
      }),
    });
    try {
      renderApp();
      await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
      act(() => {
        click?.({ target: 'something-else' });
        click?.({});
      });
      expect(screen.getByText('dashboard.welcome 👋')).toBeInTheDocument();
      expect(screen.queryByText('batchQueue.title')).not.toBeInTheDocument();
    } finally {
      Object.assign(window.electronAPI, { onNotificationClicked: original });
    }
  }, 30000);

  it('navigates to the convert page via the drawer', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    fireEvent.click(screen.getByTestId('nav-item-convert'));
    expect(await screen.findByText('convert.title', {}, { timeout: 20000 })).toBeInTheDocument();
  }, 30000);

  it('paints the skeleton of the incoming page while its chunk loads', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    // The About page has not been opened yet in this file, so its chunk is
    // still in flight: the skeleton is what the user gets to see.
    fireEvent.click(screen.getByTestId('nav-item-about'));
    expect(screen.getByRole('status', { name: 'app.loading' })).toBeInTheDocument();
    expect(await screen.findByText('about.title', {}, { timeout: 20000 })).toBeInTheDocument();
  }, 30000);

  it('resets the main scroll position when the route changes', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    const main = document.querySelector('main')!;
    main.scrollTop = 640;
    main.scrollLeft = 120;

    fireEvent.click(screen.getByTestId('nav-item-convert'));
    expect(await screen.findByText('convert.title', {}, { timeout: 20000 })).toBeInTheDocument();
    expect(main.scrollTop).toBe(0);
    expect(main.scrollLeft).toBe(0);
  }, 30000);

  it('lets the copilot own its scroll container', async () => {
    renderApp(['/copilot']);
    await screen.findByTestId('copilot-conversation', {}, { timeout: 20000 });
    const main = document.querySelector('main')!;
    expect(styleFor(main)).toMatch(/overflow:\s*hidden/);
  }, 30000);

  it('lets history own its scroll container', async () => {
    renderApp(['/history']);
    expect(await screen.findByText('history.title', {}, { timeout: 20000 })).toBeInTheDocument();
    const main = document.querySelector('main')!;
    expect(styleFor(main)).toMatch(/overflow:\s*hidden/);
  }, 30000);

  it('opens the permanent drawer condensed with icon-only nav rows', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    const drawerItem = screen.getByTestId('nav-item-convert');
    expect(within(drawerItem).queryByText('nav.convert')).not.toBeInTheDocument();
    fireEvent.mouseOver(drawerItem);
    expect((await screen.findByRole('tooltip')).textContent).toBe('nav.convert');
  });

  it('persists the drawer layout when the user expands the drawer', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });

    fireEvent.click(screen.getByTestId('drawer-condense-button'));
    expect(useSettingsStore.getState().drawerCondensed).toBe(false);
    expect(within(screen.getByTestId('nav-item-convert')).getByText('nav.convert')).toBeInTheDocument();
    expect(localStorage.getItem(DRAWER_CONDENSED_STORAGE_KEY)).toBe('false');

    fireEvent.click(screen.getByTestId('drawer-condense-button'));
    expect(useSettingsStore.getState().drawerCondensed).toBe(true);
    expect(within(screen.getByTestId('nav-item-convert')).queryByText('nav.convert')).not.toBeInTheDocument();
    expect(localStorage.getItem(DRAWER_CONDENSED_STORAGE_KEY)).toBe('true');
  });

  it('stores log messages received from the shared stream', async () => {
    renderApp();
    await waitFor(() => expect(onLogMessageMock).toHaveBeenCalled(), { timeout: 10000 });
    const callback = onLogMessageMock.mock.calls[0][0];
    const entry: LogEntry = {
      timestamp: '2026-07-31T12:00:00.000Z',
      level: 'INFO',
      text: 'incoming log',
      source: 'main',
      seq: 1,
    };
    callback(entry);
    await waitFor(() => expect(useLogStore.getState().entries).toContainEqual(entry));
  });

  it('stores audit entries received from the main process', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    const callback = onAuditEntryMock.mock.calls[0][0];
    const entry: AuditEntry = {
      id: 'audit-1',
      timestamp: '2026-07-31T12:00:00.000Z',
      tool: 'convert_media',
      tier: 2,
      argsDigest: 'deadbeef',
      result: 'ok',
    };
    callback(entry);
    expect(useAuditStore.getState().entries).toContainEqual(entry);
  });

  it('shows error-store failures in the unified toast viewport', async () => {
    useErrorStore.getState().showError({
      code: 'CONVERSION_FAILED',
      message: 'Conversion exploded',
      detail: 'encoder crashed',
      timestamp: Date.now(),
    });
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    expect(screen.getByText('toast.error.CONVERSION_FAILED')).toBeInTheDocument();
    expect(screen.getByText('encoder crashed')).toBeInTheDocument();
  });

  it('renders the mobile menu button and opens the drawer on mobile', async () => {
    vi.stubGlobal('matchMedia', createMatchMedia(true));
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    const menuButton = document.querySelector('[data-icon="bars"]')!.closest('button')!;
    fireEvent.click(menuButton);
    fireEvent.click(await screen.findByTestId('nav-item-convert', {}, { timeout: 10000 }));
    expect(await screen.findByText('convert.title', {}, { timeout: 20000 })).toBeInTheDocument();
  });

  it('shows a red blip on the audio-extract nav item while an extraction is running', async () => {
    useAudioExtractStore.setState({ isConverting: true });
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    expect(screen.getByTestId('nav-audio-extract-blip')).toBeInTheDocument();
  });

  it('hides the audio-extract blip when no extraction is running', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    expect(screen.queryByTestId('nav-audio-extract-blip')).not.toBeInTheDocument();
  });

  it('shows a red blip on the video-cut nav item while a cut is running', async () => {
    useVideoCutStore.getState().setIsCutting(true);
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    expect(screen.getByTestId('nav-video-cut-blip')).toBeInTheDocument();
  });

  it('hides the video-cut blip when no cut is running', async () => {
    renderApp();
    await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 });
    expect(screen.queryByTestId('nav-video-cut-blip')).not.toBeInTheDocument();
  });

  it('shows a red blip on the workflows nav item while a run is active', async () => {
    const { useWorkflowStore } = await import('../stores/workflowStore');
    const { WORKFLOW_RUN_STATUS } = await import('../../shared/workflows/types');
    act(() => {
      useWorkflowStore.setState({
        runs: {
          'run-1': {
            runId: 'run-1',
            status: WORKFLOW_RUN_STATUS.RUNNING,
            progress: 25,
            workflowId: 'wf-1',
            workflowName: 'Pipeline',
            startedAt: 1,
            updatedAt: 2,
            nodeStatuses: {},
            nodeProgress: {},
            events: [],
          },
        },
      });
    });
    try {
      renderApp();
      await screen.findByTestId('nav-item-workflows', {}, { timeout: 10000 });
      expect(screen.getByTestId('nav-workflows-blip')).toBeInTheDocument();
    } finally {
      act(() => {
        useWorkflowStore.setState({ runs: {} });
      });
    }
  });

  it('hides the workflows blip when no run is active', async () => {
    const { useWorkflowStore } = await import('../stores/workflowStore');
    const { WORKFLOW_RUN_STATUS } = await import('../../shared/workflows/types');
    act(() => {
      useWorkflowStore.setState({
        runs: {
          'run-1': {
            runId: 'run-1',
            status: WORKFLOW_RUN_STATUS.SUCCEEDED,
            progress: 100,
            workflowId: 'wf-1',
            workflowName: 'Pipeline',
            startedAt: 1,
            updatedAt: 2,
            nodeStatuses: {},
            nodeProgress: {},
            events: [],
          },
        },
      });
    });
    try {
      renderApp();
      await screen.findByTestId('nav-item-workflows', {}, { timeout: 10000 });
      expect(screen.queryByTestId('nav-workflows-blip')).not.toBeInTheDocument();
    } finally {
      act(() => {
        useWorkflowStore.setState({ runs: {} });
      });
    }
  });

  it('records a root page view when the location has no pathname', async () => {
    expectCrash('consoleWarn', /relative pathnames are not supported in memory history/);
    render(
      <MemoryRouter initialEntries={[{ pathname: '', search: '', hash: '' }]}>
        <App />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(recordAnalyticsEventMock).toHaveBeenCalledWith(expect.objectContaining({ name: 'page_viewed', props: { path: '/' } })),
    );
  });

  it('redirects away from workflows when the feature flag is disabled', async () => {
    vi.mocked(window.electronAPI.analyticsGetState).mockResolvedValue({
      enabled: true,
      backend: 'noop',
      featureFlags: { workflows_page: false },
    });
    resetFeatureFlagsForTests();

    renderApp(['/workflows']);

    expect(await screen.findByText('dashboard.welcome 👋', {}, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.queryByText('workflows.title')).not.toBeInTheDocument();
  });

  it('keeps the workflows route open until the feature flag resolves', async () => {
    let resolveState: (value: {
      enabled: boolean;
      backend: string;
      featureFlags?: Record<string, string | number | boolean>;
    }) => void = () => {};
    vi.mocked(window.electronAPI.analyticsGetState).mockReturnValue(
      new Promise((resolve) => {
        resolveState = resolve;
      }),
    );
    resetFeatureFlagsForTests();

    renderApp(['/workflows']);

    // The flag is still unknown: the route must not redirect on a guess.
    await waitFor(() => {
      expect(screen.queryByText('dashboard.welcome 👋')).not.toBeInTheDocument();
    });

    resolveState({ enabled: true, backend: 'noop', featureFlags: { workflows_page: true } });

    expect(await screen.findByText('workflows.title', {}, { timeout: 10000 })).toBeInTheDocument();
  });
});
