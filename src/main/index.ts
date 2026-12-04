/**
 * @fileoverview Main process entry point for the EncodeX Electron application.
 * Handles window creation, IPC registration, CLI mode, and application lifecycle.
 *
 * On startup, {@link isCliMode} decides between two mutually exclusive modes:
 *
 *  - CLI mode (started with `--cli`, `-h`/`--help`, a subcommand, or two
 *    positional args):
 *    waits for `app.whenReady()`, runs {@link runCli}, and exits with the
 *    mapped exit code.
 *  - GUI mode (default): appends an `autoplay-policy` switch, creates a
 *    frameless splash window followed by the main window, registers IPC
 *    handlers, patches `console` methods so renderer-visible logs are forwarded
 *    over IPC, and wires the `window-all-closed` / `activate` lifecycle events.
 *
 * The module has no exports; its top-level code runs once when loaded.
 */

import './mcp-stdio-bootstrap';

import { app, BrowserWindow, Menu, session, shell } from 'electron';
import { config as loadDotenv } from 'dotenv';

if (!app.isPackaged) loadDotenv({ quiet: true });

const isStoreManagedBuild = process.platform === 'win32' && (process as NodeJS.Process & { windowsStore?: boolean }).windowsStore === true;
import { randomUUID } from 'crypto';
import * as path from 'path';
import * as fs from 'fs';
import { format as formatArgs } from 'util';
import { registerIpcHandlers } from './ipc/handlers';
import { cancelAllAutomationRuns } from './automations';
import { initNotifier } from './notifications/notifier';
import { resolvePreloadPath, resolveRendererEntryPath, resolveWindowIconPath } from './paths';
import { logHub } from './logs/log-hub';
import { subscribeWindowToLogHub, unsubscribeWindowFromLogHub } from './logs/logs-window';
import { isDevMode } from './ipc/dev';
import { runCli, mapCliErrorToExitCode, cliErrorMessage } from './cli/cli';
import { cliConfig, error as printCliError } from './cli/cli-ui';
import { runMcpServer } from '../mcp/run';
import { resolveOutputFolder } from './output-folder';
import { createMcpServer } from '../mcp/server';
import { MCPJobManager } from '../mcp/jobs/manager';
import { registerGuiTools } from './mcp/gui-tools';
import { startMcpHttpServer } from './mcp/http-server';
import type { McpHttpHandle } from './mcp/http-server';
import { getLocalMcpClient } from './mcp/local-client';
import { setLocalMcpClientProvider } from './mcp/ui-ipc';
import { readMcpSettings } from './mcp/settings';
import type { McpSettings } from './mcp/settings';
import { registerMcpSettingsIpc } from './mcp/settings-ipc';
import { getVideoPreview } from './video-preview';
import { checkForUpdate, autoInstallPendingUpdate } from './updater';
import { createTranscoder } from './transcoders/factory';
import type { McpServer } from '@modelcontextprotocol/server';
import { Logger } from '../shared/logger';
import { WINDOW_SIZE, DEV_SERVER_URL, APP_NAME, EXIT_CODES, SPLASH_SIZE, SPLASH_HTML, SPLASH_BACKGROUND } from '../shared/app-constants';
import { IPC } from '../shared/ipc-channels';
import { CLI_SUBCOMMANDS } from '../shared/constants';
import {
  LOG_ACTIVATE_EVENT_MAIN_WINDOW_NULL,
  LOG_ALL_WINDOWS_CLOSED_PLATFORM,
  LOG_APP_READY_CREATING_SPLASH_AND_MAIN_WINDOWS,
  LOG_CLI_COMPLETED_SUCCESSFULLY,
  LOG_CLI_FAILED,
  LOG_CREATING_MAIN_WINDOW,
  LOG_CREATING_SPLASH_WINDOW,
  LOG_LOADING_DEV_SERVER_URL,
  LOG_LOADING_PRODUCTION_RENDERER,
  LOG_MAIN_WINDOW_CLOSED,
  LOG_MAIN_WINDOW_READY_SHOWING,
  LOG_SPLASH_WINDOW_CLOSED,
  LOG_STARTING_IN_CLI_MODE_ARGV,
  LOG_MONITORING_RENDER_PROCESS_GONE,
  LOG_MONITORING_CHILD_PROCESS_GONE,
  LOG_MCP_EMBEDDED_STARTING,
  LOG_MCP_EMBEDDED_START_FAILED,
  LOG_MCP_EMBEDDED_DISABLED,
} from '../shared/log-constants';
import { captureException, closeMonitoring, initMonitoring } from '../shared/monitoring/MonitoringService';
import type { MonitoringConfig } from '../shared/monitoring/types';
import { closeAnalytics, flushAnalytics, initAnalytics } from '../shared/analytics/AnalyticsService';
import type { AnalyticsConfig } from '../shared/analytics/types';
import { recordAnalyticsEvent } from '../shared/analytics/AnalyticsService';
import { createAnalyticsEvent } from '../shared/analytics/events';
import { SENTRY_BUILD_CONFIG } from './generated/sentryBuildConfig';
import { APTABASE_BUILD_CONFIG } from './generated/aptabaseBuildConfig';
import { POSTHOG_BUILD_CONFIG } from './generated/posthogBuildConfig';
import { detectHardwareAcceleration } from './analytics/hardware';
import { readMonitoringConsent } from './monitoring/consent';
import { registerMonitoringIpcBridge } from './monitoring/ipcBridge';
import { installContentSecurityPolicy } from './security/csp';
import { resolveMainMonitorProvider } from './monitoring/providerFactory';
import { readAnalyticsConsent } from './analytics/consent';
import { registerAnalyticsIpcBridge } from './analytics/ipcBridge';
import { resolveMainAnalyticsProvider } from './analytics/providerFactory';

const log = new Logger('main/index');

/** Consent state read during {@link bootstrapMonitoring}; consumed by the IPC bridge registration. @type {boolean} */
let monitoringConsentAtBoot = true;

/** Consent state read during {@link bootstrapAnalytics}; consumed by the analytics IPC bridge registration. @type {boolean} */
let analyticsConsentAtBoot = true;

/** Wall-clock timestamp when the process started; drives the app_quit session length. @type {number} */
const SESSION_STARTED_AT = Date.now();

/** Set when the renderer process dies unexpectedly during this session. @type {boolean} */
let rendererCrashedDuringSession = false;

/** userData-relative JSON file recording the version whose first run was already observed. @const {string} */
const ANALYTICS_INSTALL_MARKER_FILE = 'analytics-install-marker.json';

/** userData-relative file holding the stable anonymous analytics installation id. @const {string} */
const ANALYTICS_INSTALL_ID_FILE = 'analytics-install-id.txt';

/**
 * Resolves the stable anonymous installation id used as the PostHog distinct
 * id. It is a random UUID stored in userData - never a user identity or PII -
 * and lets retention be measured across sessions. Read/write failures fall
 * back to a fresh per-process id so analytics never blocks startup.
 * @param {string} userDataDir - The app's userData directory.
 * @returns {string} The persisted (or newly generated) anonymous installation id.
 */
function resolveAnalyticsInstallId(userDataDir: string): string {
  const idPath = path.join(userDataDir, ANALYTICS_INSTALL_ID_FILE);
  try {
    const existing = fs.readFileSync(idPath, 'utf8').trim();
    if (existing) return existing;
  } catch {
    // Missing/unreadable id: fall through and create one.
  }
  const id = randomUUID();
  try {
    fs.writeFileSync(idPath, id, 'utf8');
  } catch {
    // Non-fatal: a later launch will generate a new id.
  }
  return id;
}

/**
 * Initializes the monitoring subsystem as early as possible in the main
 * process (both GUI and CLI modes share this path).
 *
 * Reads the persisted user consent (`userData/monitoring-consent.json`,
 * defaulting to enabled) and activates the provider resolved by
 * {@link resolveMainMonitorProvider} - Sentry when a DSN is configured, the
 * no-op fallback otherwise. Failures are swallowed: monitoring must never
 * prevent startup.
 *
 * @returns {Promise<void>} Resolves once initialization attempts have settled.
 */
async function bootstrapMonitoring(): Promise<void> {
  try {
    const consent = readMonitoringConsent(app.getPath('userData'));
    monitoringConsentAtBoot = consent;
    const config: MonitoringConfig = {
      enabled: consent,
      // Runtime env wins; the generated build-time value covers packaged
      // releases where end users cannot set SENTRY_DSN.
      dsn: process.env.SENTRY_DSN ?? SENTRY_BUILD_CONFIG.dsn,
      environment:
        process.env.SENTRY_ENVIRONMENT ||
        SENTRY_BUILD_CONFIG.environment ||
        (process.env.NODE_ENV === 'development' ? 'development' : 'production'),
      release: `encodex@${app.getVersion()}`,
      // Set SENTRY_DEBUG=1 to watch the SDK log envelope delivery locally.
      debug: process.env.SENTRY_DEBUG === '1',
    };
    await initMonitoring(config, resolveMainMonitorProvider);
  } catch (err) {
    log.error('Monitoring bootstrap failed:', err);
  }
}

function resolvePostHogLogsEnabled(): boolean {
  const value = process.env.POSTHOG_LOGS_ENABLED;
  if (value === undefined) return POSTHOG_BUILD_CONFIG.logsEnabled;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return POSTHOG_BUILD_CONFIG.logsEnabled;
}

/**
 * Initializes the analytics subsystem as early as possible in the main
 * process (both GUI and CLI modes share this path).
 *
 * Reads the persisted user consent (`userData/analytics-consent.json`, seeded
 * from monitoring consent when missing and defaulting to enabled) and
 * activates the provider resolved by {@link resolveMainAnalyticsProvider} -
 * PostHog when its project token is configured, Aptabase when its App Key is
 * configured, and the no-op fallback otherwise.
 *
 * MUST be invoked before `app.whenReady()`: the Aptabase SDK registers its
 * custom `aptabase-ipc` scheme synchronously inside `initialize` (D7).
 * Failures are swallowed: analytics must never prevent startup.
 *
 * @returns {Promise<void>} Resolves once initialization attempts have settled.
 */
async function bootstrapAnalytics(): Promise<void> {
  try {
    const consent = readAnalyticsConsent(app.getPath('userData'));
    analyticsConsentAtBoot = consent;
    const config: AnalyticsConfig = {
      enabled: consent,
      // Runtime env wins; the generated build-time value covers packaged
      // releases where end users cannot set APTABASE_APP_KEY.
      appKey: process.env.APTABASE_APP_KEY ?? APTABASE_BUILD_CONFIG.appKey,
      host: process.env.APTABASE_HOST ?? APTABASE_BUILD_CONFIG.host,
      posthogHost: process.env.POSTHOG_HOST ?? POSTHOG_BUILD_CONFIG.host,
      posthogLogsEnabled: resolvePostHogLogsEnabled(),
      projectToken: process.env.POSTHOG_PROJECT_TOKEN ?? POSTHOG_BUILD_CONFIG.projectToken,
      installId: resolveAnalyticsInstallId(app.getPath('userData')),
      environment:
        process.env.APTABASE_ENVIRONMENT ||
        APTABASE_BUILD_CONFIG.environment ||
        (process.env.NODE_ENV === 'development' ? 'development' : 'production'),
      release: `encodex@${app.getVersion()}`,
      // Set APTABASE_DEBUG=1 to watch the SDK log event delivery locally.
      debug: process.env.APTABASE_DEBUG === '1',
      mode: process.argv.includes('--cli') ? 'cli' : process.argv.includes('--mcp') ? 'mcp' : 'gui',
      channel: process.env.NODE_ENV === 'development' || !app.isPackaged ? 'dev' : 'prod',
      appVersion: app.getVersion(),
      locale: app.getLocale(),
      hwAccelAvailable: detectHardwareAcceleration(),
    };
    await initAnalytics(config, resolveMainAnalyticsProvider);
  } catch (err) {
    log.error('Analytics bootstrap failed:', err);
  }
}

/**
 * Reports unexpected Electron child-process deaths through the monitoring
 * facade. Node-level uncaught exceptions and unhandled rejections are left to
 * the active SDKs' built-in global handlers so each crash is captured once.
 *
 * @returns {void}
 */
function registerChildProcessCrashHandler(): void {
  app.on('child-process-gone', (_event, details) => {
    if (details.reason === 'clean-exit') return;
    log.warn(LOG_MONITORING_CHILD_PROCESS_GONE, details.type, details.reason);
    captureException(new Error(`Child ${details.type} process gone: ${details.reason}`), {
      tags: { handler: 'child-process-gone', processType: details.type, reason: details.reason },
    });
  });
}

// Start monitoring before anything else runs; do not block module execution.
// Analytics is chained AFTER monitoring settles: Sentry's main SDK replaces the
// privileged-scheme list during its own registration (installing a proxy so
// later calls append). If Aptabase registered first, Sentry's replace would
// drop `aptabase-ipc`, and renderer fetch() would fail with
// "URL scheme aptabase-ipc is not supported" even though the handler exists.
void bootstrapMonitoring().finally(() => {
  // Start analytics before `app.whenReady()` (D7): the Aptabase SDK preregisters
  // its custom protocol scheme synchronously inside initialize().
  void bootstrapAnalytics();
});
registerChildProcessCrashHandler();

/**
 * Determines whether the app should start in CLI mode based on process args.
 *
 * Returns `true` when `--cli`, `-h`, `--help`, or a CLI subcommand name is
 * present, or when at least two non-option positional arguments (input and
 * output) follow the script path. Otherwise `false` (GUI mode).
 *
 * @returns {boolean} `true` if the app should run as a CLI, `false` for GUI.
 */
function isCliMode(): boolean {
  const argv = process.argv;
  if (argv.includes('--cli') || argv.includes('-h') || argv.includes('--help')) {
    return true;
  }
  if (argv.some((arg) => (CLI_SUBCOMMANDS as readonly string[]).includes(arg as never))) {
    return true;
  }
  const args = argv.slice(2).filter((a) => !a.startsWith('-'));
  return args.length >= 2;
}

if (process.platform === 'win32') {
  try {
    if (!isStoreManagedBuild) app.setAppUserModelId('com.encodex.app');
  } catch {
    /* ignore */
  }
}

if (process.argv.includes('--mcp')) {
  // MCP mode is headless and spawns no windows: disable Chromium's GPU so
  // short-lived spawns (MCP clients, CI) never crash in the GPU process.
  app.disableHardwareAcceleration();
  // stdout was reserved for JSON-RPC before any module loaded by
  // ./mcp-stdio-bootstrap, imported first below.
  log.info('Starting in MCP server mode');
  if (process.platform === 'win32') {
    try {
      if (!isStoreManagedBuild) app.setAppUserModelId('com.encodex.app');
    } catch {
      /* ignore */
    }
  }
  app.whenReady().then(async () => {
    try {
      await runMcpServer({ outputDir: resolveOutputFolder(app.getPath('userData'), app.getPath('videos')) });
      log.info('MCP server session ended, exiting');
      await closeMonitoring();
      await closeAnalytics();
      app.exit(EXIT_CODES.SUCCESS);
    } catch (err) {
      log.error('MCP server failed:', err);
      captureException(err, { tags: { handler: 'mcp', process: 'main' } });
      await closeMonitoring();
      await closeAnalytics();
      app.exit(EXIT_CODES.ERROR);
    }
  });
} else if (isCliMode()) {
  // Keep CLI stdout reserved for command output: every internal log line
  // (Logger.debug/info routes through console.log) is redirected to stderr so
  // `--json` data stays parseable. This mirrors the stream-routing contract in
  // cli-ui.ts ("status goes to stderr, stdout carries only data").
  console.log = (...args: unknown[]) => {
    process.stderr.write(`${formatArgs(...args)}\n`);
  };
  log.info(LOG_STARTING_IN_CLI_MODE_ARGV, process.argv.slice(2));
  const cliSubcommand = process.argv.find((arg) => (CLI_SUBCOMMANDS as readonly string[]).includes(arg as never)) as string | undefined;
  /** CLI wall-clock start, used for `cli_completed` durationSec. @type {number} */
  const cliStartedAt = Date.now();
  recordAnalyticsEvent(
    createAnalyticsEvent('cli_invoked', {
      version: app.getVersion(),
      platform: process.platform,
      arch: process.arch,
      subcommand: cliSubcommand,
      hwAccel: process.argv.includes('--hwaccel'),
    }),
  );
  app.whenReady().then(() => {
    runCli()
      .then(async () => {
        log.info(LOG_CLI_COMPLETED_SUCCESSFULLY);
        recordAnalyticsEvent(
          createAnalyticsEvent('cli_completed', {
            subcommand: cliSubcommand,
            outcome: 'ok',
            durationSec: Math.round((Date.now() - cliStartedAt) / 1000),
          }),
        );
        // Drain any buffered pre-init analytics (e.g. `cli_invoked`) plus
        // in-flight requests before the process exits (Phase 5.4).
        await flushAnalytics(5000);
        await closeMonitoring();
        await closeAnalytics();
        app.exit(EXIT_CODES.SUCCESS);
      })
      .catch(async (err) => {
        // CLI failures surface as a single-line human message on stderr - never
        // a Node stack trace (the "stack-trace-free stderr" contract). The full
        // diagnostic (including the normalized stack) stays behind `--verbose`.
        printCliError(cliErrorMessage(err));
        if (cliConfig.verbose) log.error(LOG_CLI_FAILED, err);
        captureException(err, { tags: { handler: 'cli', process: 'main' } });
        recordAnalyticsEvent(
          createAnalyticsEvent('cli_completed', {
            subcommand: cliSubcommand,
            outcome: 'error',
            durationSec: Math.round((Date.now() - cliStartedAt) / 1000),
          }),
        );
        await closeMonitoring();
        await closeAnalytics();
        app.exit(mapCliErrorToExitCode(err));
      });
  });
} else {
  const gotSingleInstanceLock = app.requestSingleInstanceLock();
  if (!gotSingleInstanceLock) {
    app.quit();
  } else {
    app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
    /** The main application window, or `null` once it has been closed. @type {BrowserWindow | null} */
    let mainWindow: BrowserWindow | null = null;
    /** The splash window shown while the app loads, or `null` once closed. @type {BrowserWindow | null} */
    let splashWindow: BrowserWindow | null = null;

    app.on('second-instance', () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    });

    /** Running embedded (Phase 2) MCP HTTP server handle, or `null`. @type {McpHttpHandle | null} */
    let mcpHttpHandle: McpHttpHandle | null = null;
    /** Shared job manager backing both the core and GUI-parity MCP tools. @type {MCPJobManager | null} */
    let mcpJobManager: MCPJobManager | null = null;

    /**
     * Builds a fresh embedded MCP server for one HTTP session: the core surface
     * from {@link createMcpServer} plus the GUI-parity tools. Every session
     * shares the same {@link MCPJobManager} so queue operations (list/cancel)
     * observe the same jobs as the conversion tools regardless of which session
     * started them.
     * @returns {McpServer} A configured, unconnected MCP server.
     */
    function createSessionMcpServer(): McpServer {
      if (!mcpJobManager) {
        mcpJobManager = new MCPJobManager({ transcoderFactory: createTranscoder });
      }
      const server = createMcpServer({
        jobManager: mcpJobManager,
        outputDir: resolveOutputFolder(app.getPath('userData'), app.getPath('videos')),
        onAudit: (entry) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send(IPC.AUDIT_ENTRY, entry);
          }
        },
      });
      registerGuiTools(server, {
        jobManager: mcpJobManager,
        appVersion: app.getVersion(),
        transcoderFactory: createTranscoder,
        getPreviewFrame: getVideoPreview,
        checkForUpdate,
      });
      return server;
    }

    /**
     * Stops the embedded HTTP server if one is running (idempotent).
     * @returns {Promise<void>} Resolves once the listener and all sessions close.
     */
    async function stopEmbeddedMcpServer(): Promise<void> {
      const handle = mcpHttpHandle;
      mcpHttpHandle = null;
      if (handle) {
        try {
          await handle.close();
        } catch (err) {
          log.warn(LOG_MCP_EMBEDDED_START_FAILED, 'stopping failed:', err);
        }
      }
    }

    /**
     * Reconciles the embedded MCP HTTP server with a settings snapshot: starts it
     * when enabled (restarting when already running to pick up port/token
     * changes) and stops it when disabled. Failures are logged and swallowed so a
     * bad port never breaks the app.
     * @param {McpSettings} settings - The authoritative settings to apply.
     * @returns {Promise<void>} Resolves once reconciliation settles.
     */
    async function reconcileMcpServer(settings: McpSettings): Promise<void> {
      if (!settings.enabled) {
        log.info(LOG_MCP_EMBEDDED_DISABLED);
        await stopEmbeddedMcpServer();
        return;
      }
      if (mcpHttpHandle) {
        await stopEmbeddedMcpServer();
      }
      log.info(LOG_MCP_EMBEDDED_STARTING, `port=${settings.port}`);
      try {
        mcpHttpHandle = await startMcpHttpServer(() => createSessionMcpServer(), settings);
      } catch (err) {
        mcpHttpHandle = null;
        log.error(LOG_MCP_EMBEDDED_START_FAILED, err);
      }
    }

    /**
     * Live callback wired into {@link registerMcpSettingsIpc}: every successful
     * settings update reconciles the running server without a restart.
     * @param {McpSettings} settings - The freshly persisted settings.
     * @returns {void}
     */
    function applyMcpSettings(settings: McpSettings): void {
      void reconcileMcpServer(settings);
    }

    /**
     * Creates the frameless, always-on-top splash window shown while the main
     * window loads.
     *
     * The splash is a small fixed-size, non-resizable, non-minimizable,
     * taskbar-hidden BrowserWindow that loads `SPLASH_HTML` from the app path
     * with a sandboxed, context-isolated renderer. It is created hidden and only
     * shown once the page (including the banner image) has finished loading, so
     * the user never sees an empty container. Its `closed` event clears the
     * module variable so the window reference is not leaked.
     *
     * @returns {void}
     */
    function createSplashWindow(): void {
      log.info(LOG_CREATING_SPLASH_WINDOW);
      splashWindow = new BrowserWindow({
        width: SPLASH_SIZE.WIDTH,
        height: SPLASH_SIZE.HEIGHT,
        title: APP_NAME,
        frame: false,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        center: true,
        show: false,
        backgroundColor: SPLASH_BACKGROUND,
        ...(process.platform !== 'darwin' ? { icon: resolveWindowIconPath() } : {}),
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: true,
        },
      });
      splashWindow.loadFile(path.join(app.getAppPath(), SPLASH_HTML));
      splashWindow.webContents.once('did-finish-load', () => {
        splashWindow?.show();
      });
      splashWindow.on('closed', () => {
        log.info(LOG_SPLASH_WINDOW_CLOSED);
        splashWindow = null;
      });
    }

    /**
     * Creates the main application window and wires up its IPC, console, and
     * lifecycle handlers.
     *
     * The window is frameless, hidden until `ready-to-show`, and uses the preload
     * script with context isolation enabled and node integration disabled. It
     * registers IPC handlers via {@link registerIpcHandlers}, patches console
     * forwarding via {@link patchConsole}, closes the splash once ready, and
     * loads the Vite dev server in development/`--dev` mode (opening devtools)
     * or the built renderer HTML otherwise.
     *
     * @returns {void}
     */
    function createWindow(): void {
      log.info(LOG_CREATING_MAIN_WINDOW);
      Menu.setApplicationMenu(null);
      mainWindow = new BrowserWindow({
        width: WINDOW_SIZE.WIDTH,
        height: WINDOW_SIZE.HEIGHT,
        minWidth: WINDOW_SIZE.MIN_WIDTH,
        minHeight: WINDOW_SIZE.MIN_HEIGHT,
        title: APP_NAME,
        frame: false,
        show: false,
        ...(process.platform !== 'darwin' ? { icon: resolveWindowIconPath() } : {}),
        webPreferences: {
          preload: resolvePreloadPath(),
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: false,
        },
      });

      registerIpcHandlers(mainWindow);
      initNotifier({ getMainWindow: () => mainWindow });
      // The main window shows the log, so it subscribes to the hub: every entry
      // the main process publishes - and every entry the renderer mirrors back -
      // is delivered to it over IPC.LOG_MESSAGE.
      const createdWindow = mainWindow;
      const logSubscription = subscribeWindowToLogHub(createdWindow);
      // The in-app MCP App views call tools through the in-process client, which
      // talks to the same session server (and the same job manager) the embedded
      // HTTP server exposes: a view that cancels a job cancels the job the app's
      // queue shows.
      setLocalMcpClientProvider(() => getLocalMcpClient(() => createSessionMcpServer()));
      registerMonitoringIpcBridge({ userDataDir: app.getPath('userData'), consentEnabled: monitoringConsentAtBoot });
      registerAnalyticsIpcBridge({ userDataDir: app.getPath('userData'), consentEnabled: analyticsConsentAtBoot });

      /**
       * Reports unexpected renderer deaths (crashes, OOM kills) through the
       * monitoring facade. Clean exits are ignored.
       */
      mainWindow.webContents.on('render-process-gone', (_event, details) => {
        if (details.reason === 'clean-exit') return;
        rendererCrashedDuringSession = true;
        log.error(LOG_MONITORING_RENDER_PROCESS_GONE, details.reason, details.exitCode);
        captureException(new Error(`Renderer process gone: ${details.reason} (exitCode ${details.exitCode})`), {
          tags: { handler: 'render-process-gone', reason: details.reason },
          extra: { exitCode: details.exitCode },
        });
      });

      /**
       * Routes external http(s) links opened from the renderer (e.g. the GitHub
       * links on the About page) to the system browser instead of navigating the
       * app window. All new windows are denied; allowed URLs are opened via
       * Electron's `shell.openExternal`.
       */
      mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith('https://') || url.startsWith('http://')) {
          void shell.openExternal(url);
        }
        return { action: 'deny' };
      });

      mainWindow.on('ready-to-show', () => {
        log.info(LOG_MAIN_WINDOW_READY_SHOWING);
        mainWindow?.show();
        if (splashWindow && !splashWindow.isDestroyed()) {
          splashWindow.close();
        }
      });

      if (process.env.NODE_ENV === 'development' || process.argv.includes('--dev')) {
        log.info(LOG_LOADING_DEV_SERVER_URL, DEV_SERVER_URL);
        mainWindow.loadURL(DEV_SERVER_URL);
        mainWindow.webContents.openDevTools();
      } else {
        log.info(LOG_LOADING_PRODUCTION_RENDERER);
        mainWindow.loadFile(resolveRendererEntryPath());
      }

      mainWindow.on('closed', () => {
        log.info(LOG_MAIN_WINDOW_CLOSED);
        unsubscribeWindowFromLogHub(logSubscription);
        mainWindow = null;
      });
    }

    app.whenReady().then(() => {
      log.info(LOG_APP_READY_CREATING_SPLASH_AND_MAIN_WINDOWS);
      // The renderer CSP ships as a response header (see src/shared/csp.ts) so Electron's security
      // advisory sees it; it must be registered before any window loads a document. Development mode
      // needs the relaxed variant: Vite's inline React-refresh preamble is blocked by
      // `script-src 'self'`, which kills the module graph and leaves a blank window.
      installContentSecurityPolicy(session.defaultSession, {
        dev: isDevMode(),
        posthogHost: process.env.POSTHOG_HOST ?? POSTHOG_BUILD_CONFIG.host,
      });
      recordAppInstalledOnce(app.getPath('userData'));
      recordAnalyticsEvent(
        createAnalyticsEvent('app_launched', {
          version: app.getVersion(),
          platform: process.platform,
          arch: process.arch,
        }),
      );
      void autoInstallPendingUpdate().then(() => {
        createSplashWindow();
        createWindow();
      });
      // The console is global, so it is patched once for the whole process: the
      // main window and a detached Logs window are both subscribers of the hub,
      // and a second patch would publish every message twice.
      patchConsole();
      registerMcpSettingsIpc({
        userDataDir: app.getPath('userData'),
        apply: applyMcpSettings,
      });
      void reconcileMcpServer(readMcpSettings(app.getPath('userData')));
    });

    app.on('window-all-closed', () => {
      log.info(LOG_ALL_WINDOWS_CLOSED_PLATFORM, process.platform);
      if (process.platform !== 'darwin') app.quit();
    });

    app.on('activate', () => {
      log.info(LOG_ACTIVATE_EVENT_MAIN_WINDOW_NULL, mainWindow === null);
      if (mainWindow === null) createWindow();
    });

    app.on('will-quit', () => {
      recordAnalyticsEvent(
        createAnalyticsEvent('app_quit', {
          sessionSec: Math.round((Date.now() - SESSION_STARTED_AT) / 1000),
          crashDuringSession: rendererCrashedDuringSession,
        }),
      );
      // Flush any queued monitoring events before the process dies. Fire-and-
      // forget: quitting must never wait indefinitely on the network.
      void closeMonitoring();
      // Drain pending usage-analytics requests, then shut analytics down too.
      void flushAnalytics(5000).finally(() => {
        void closeAnalytics();
      });
      // Stop the embedded MCP HTTP server and its sessions.
      void stopEmbeddedMcpServer();
      cancelAllAutomationRuns();
    });
  }

  /**
   * Records `app_installed` once per installed version: the first run of a given
   * version emits the event and then writes a userData marker containing that
   * version, so subsequent launches (and dev-mode reloads) stay silent. A missing
   * or unreadable marker counts as the first recorded run; marker-write failures
   * are swallowed so a read-only userData directory can never block startup.
   * @param {string} userDataDir - The app's userData directory.
   * @returns {void}
   */
  function recordAppInstalledOnce(userDataDir: string): void {
    const markerPath = path.join(userDataDir, ANALYTICS_INSTALL_MARKER_FILE);
    let recordedVersion = '';
    try {
      recordedVersion = fs.readFileSync(markerPath, 'utf8').trim();
    } catch {
      recordedVersion = '';
    }
    if (recordedVersion === app.getVersion()) return;
    recordAnalyticsEvent(
      createAnalyticsEvent('app_installed', {
        version: app.getVersion(),
        platform: process.platform,
        arch: process.arch,
      }),
    );
    try {
      fs.writeFileSync(markerPath, app.getVersion(), 'utf8');
    } catch {
      // Marker write failure is non-fatal; a future launch may re-emit the event.
    }
  }

  /**
   * Overrides `console.log`, `console.warn`, and `console.error` in the main
   * process so that main-process messages are also forwarded to the renderer.
   *
   * Each patched method first calls the original console method, then publishes
   * an `IPC.LOG_MESSAGE` payload with a timestamp, severity level, joined message
   * text, and `source: 'main'` into the log hub, which distributes it to every
   * window that shows the log. Non-string arguments are JSON-stringified.
   *
   * The patch is installed once per process: the console object is global, so
   * patching it again when a window is recreated would wrap every call twice and
   * publish every message twice.
   *
   * @returns {void}
   */
  function patchConsole() {
    const levels: Array<{ method: 'log' | 'warn' | 'error'; level: 'INFO' | 'WARN' | 'ERROR' }> = [
      { method: 'log', level: 'INFO' },
      { method: 'warn', level: 'WARN' },
      { method: 'error', level: 'ERROR' },
    ];
    for (const { method, level } of levels) {
      const original = console[method];
      console[method] = (...args: unknown[]) => {
        original.apply(console, args);
        const text = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
        logHub.publish({ timestamp: new Date().toISOString(), level, text, source: 'main' });
      };
    }
  }
}
