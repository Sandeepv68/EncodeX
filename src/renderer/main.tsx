/**
 * @fileoverview React application entry point.
 * Mounts the root React component into the DOM.
 *
 * Responsibilities:
 *  - Imports the bundled fonts (Roboto weights 300/400/500/700) and the
 *    Font Awesome SVG core stylesheet so icons render correctly.
 *  - Patches `console.log` / `console.warn` / `console.error` to mirror every
 *    message into the renderer log store (in addition to the original output).
 *  - Registers the session cleanup that wipes transient saved data (the video
 *    cut draft) when the window unloads, keeping only persisted preferences.
 *  - Renders the `Root` component, which wires up the HashRouter, the emotion
 *    `DirectionProvider` (RTL/LTR cache), and the i18next provider around `App`.
 *  - Mounts the whole tree under `React.StrictMode` into the `#root` element.
 */

import React from 'react';
import { createRoot, type Root as ReactRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import '@fontsource/roboto/300.css';
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import '@fortawesome/fontawesome-svg-core/styles.css';
import '@xyflow/react/dist/style.css';
import { Logger } from '../shared/logger';
import { initAnalytics } from '../shared/analytics/AnalyticsService';
import type { AnalyticsConfig } from '../shared/analytics/types';
import { initPosthogSurveys } from './surveys/posthogSurveys';
import { resolveRendererAnalyticsProvider } from './analytics/providerFactory';
import App from './App';
import i18n from './i18n/config';
import { DirectionProvider } from './i18n/DirectionProvider';
import { useLanguageDirection } from './useLanguageDirection';
import { isDetachedMode, mirrorLogEntry } from './logs/detached';
import { setupSessionCleanup } from './sessionCleanup';
import { LOG_MOUNTING_REACT_APP } from '../shared/log-constants';
import type { ConsoleMethod } from './types';

/** Logger instance used by this module. @const {Logger} */
const log = new Logger('renderer/main');

/**
 * Console levels that are mirrored into the log store. Maps each patched
 * console method to the matching log level string.
 * @const {Array<{method: 'log' | 'warn' | 'error', level: 'INFO' | 'WARN' | 'ERROR'}>}
 */
const levels: Array<{ method: 'log' | 'warn' | 'error'; level: 'INFO' | 'WARN' | 'ERROR' }> = [
  { method: 'log', level: 'INFO' },
  { method: 'warn', level: 'WARN' },
  { method: 'error', level: 'ERROR' },
];

/**
 * Patches the console methods listed above so every call still hits the
 * original implementation and is mirrored to the main process with a
 * timestamp, level, serialized text, and 'renderer' as the source.
 *
 * The main process publishes the entry into the shared log hub, which sends
 * it back to every Logs view - including this one. Both the in-app and the
 * detached window therefore read one ordered stream, so they cannot drift
 * apart. Adding the entry to the local store directly as well would show it
 * twice.
 *
 * The detached window itself records nothing: it reads the shared stream
 * instead, and mirroring its own output back would show every entry twice.
 * @constant
 */
for (const { method, level } of levels) {
  const original = console[method] as ConsoleMethod;
  if (original.__encodeXPatched) {
    continue;
  }
  const patched = ((...args: unknown[]) => {
    original.apply(console, args);
    if (isDetachedMode()) {
      return;
    }
    const text = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
    const entry = {
      timestamp: new Date().toISOString(),
      level: level as 'DEBUG' | 'INFO' | 'WARN' | 'ERROR',
      text,
      source: 'renderer' as const,
    };
    mirrorLogEntry(entry);
  }) as ConsoleMethod;
  patched.__encodeXPatched = true;
  console[method] = patched;
}

/**
 * Composition root that wraps the App in all global providers.
 * Determines the text direction from the current i18n locale via
 * `useLanguageDirection`, then provides, outermost to innermost:
 * HashRouter -> DirectionProvider (emotion cache keyed per direction) ->
 * I18nextProvider -> App.
 *
 * @returns {React.JSX.Element} The fully wrapped application tree.
 */
function Root() {
  const direction = useLanguageDirection();

  return (
    <HashRouter>
      <DirectionProvider direction={direction}>
        <I18nextProvider i18n={i18n}>
          <App />
        </I18nextProvider>
      </DirectionProvider>
    </HashRouter>
  );
}

log.info(LOG_MOUNTING_REACT_APP);
/**
 * Wipes transient saved data (e.g. the video cut draft) when the window
 * unloads, keeping only the persisted preferences (theme, language,
 * always-on-top, hardware acceleration). The returned cleanup is intentionally
 * not stored: the listener lives for the whole renderer lifetime.
 *
 * The detached Logs window is skipped: it shares the app's localStorage with
 * the main window, so wiping it on close would destroy the main window's
 * in-progress work.
 */
if (!isDetachedMode()) {
  setupSessionCleanup();
}
log.info(LOG_MOUNTING_REACT_APP);

/** Global slot holding the already created React root for the `#root` container. */
const globalScope = globalThis as typeof globalThis & { __ENCODEX_REACT_ROOT__?: ReactRoot };

/**
 * Returns the root for the `#root` container, creating it on first use.
 */
function getOrCreateRoot(): ReactRoot {
  const container = document.getElementById('root');
  if (!container) {
    throw new Error('Root container #root is missing from the document');
  }
  globalScope.__ENCODEX_REACT_ROOT__ ??= createRoot(container);
  return globalScope.__ENCODEX_REACT_ROOT__;
}

/**
 * Initializes renderer-side usage analytics before the app is interacted with.
 * The backend choice mirrors the main process (which owns the App Key) via
 * `window.electronAPI.analyticsGetState()`; consent is enforced centrally by
 * the facade. Events recorded before this settles are buffered and replayed
 * on success, so early product events (onboarding, navigation) are not lost.
 *
 * @returns {Promise<void>} Resolves once init settles.
 */
async function bootstrapRendererAnalytics(): Promise<void> {
  let backend = 'noop';
  let enabled = false;
  try {
    const state = await window.electronAPI?.analyticsGetState();
    backend = state?.backend ?? 'noop';
    enabled = state?.enabled === true && backend !== 'noop';
  } catch (err) {
    log.warn('analyticsGetState failed, continuing without analytics:', err);
  }

  await initAnalytics(
    {
      enabled,
      provider: backend,
    } satisfies AnalyticsConfig,
    resolveRendererAnalyticsProvider,
  );
  await initPosthogSurveys(enabled);
}

/**
 * Mounts React first, then boots analytics in the background. Analytics buffers
 * events recorded before init settles, so mounting must never wait on a bridge
 * call: a preload that never settles would otherwise leave the user with no
 * window at all.
 */
getOrCreateRoot().render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>,
);
void bootstrapRendererAnalytics().catch((err) => log.warn('Renderer analytics bootstrap failed:', err));
