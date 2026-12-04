/**
 * @fileoverview Global vitest test setup for the EncodeX renderer and main
 * process unit tests (loaded via the `setupFiles` entry in the vitest config).
 *
 * Registers the @testing-library/jest-dom matchers and installs two shared
 * test doubles: a `react-i18next` mock whose `useTranslation` hook resolves
 * translation keys through a small inline dictionary (falling back to the key
 * itself, interpolating `{{placeholders}}`), and a `globalThis.electronAPI`
 * stub mirroring the preload bridge so components can be rendered without a
 * real Electron context. Every IPC method resolves to a benign default so
 * tests only need to override the methods they exercise.
 *
 * The crash tripwire is registered last so it wraps whatever `console` the
 * rest of this file leaves behind.
 *
 * @see src/test-utils/crash-tripwire.ts
 */

import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
import { registerCrashAssertions } from './test-utils/crash-tripwire';

/**
 * Tell React it is running under a test runner that understands `act()`.
 *
 * Without this flag React logs "The current testing environment is not
 * configured to support act(...)" on every `act()` call and, worse, skips its
 * own update accounting - so state updates escaping a test go unnoticed. It is
 * set here, once, for the whole suite rather than per test file.
 */
declare global {
  // eslint-disable-next-line no-var
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/**
 * jsdom does not implement the geometry methods on `Range`, which Lexical calls
 * when it moves the DOM selection (for example after a Shift+Enter line break
 * inside a focused editor). Without them Lexical throws
 * "selectionTarget.getBoundingClientRect is not a function". A zeroed rect is
 * enough: the tests assert behaviour, not scroll position.
 */
const emptyRect = {
  x: 0,
  y: 0,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  width: 0,
  height: 0,
  toJSON: () => ({}),
} as unknown as DOMRect;
Range.prototype.getBoundingClientRect = () => emptyRect;
Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: function* () {} }) as unknown as DOMRectList;

class ResizeObserverStub implements ResizeObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, string | number>) => {
      const map: Record<string, string> = {
        'app.searchLanguage': 'Search languages',
        'automations.runStatusAnnouncement': 'Run status: {{status}}',
        'progress.time': 'Time',
        'progress.speed': 'Speed',
        'progress.eta': 'ETA',
        'batchQueue.stats': '{{queued}} queued, {{running}} running, {{done}} done, {{failed}} failed',
        'batchQueue.etaEstimate': 'ETA ~{{eta}}',
        'batchQueue.finished': 'Batch finished: {{done}} succeeded, {{failed}} failed',
        'batchQueue.filters.all': 'All',
        'batchQueue.filters.queued': 'Queued',
        'batchQueue.filters.running': 'Running',
        'batchQueue.filters.done': 'Done',
        'batchQueue.filters.failed': 'Failed',
        'batchQueue.search': 'Search files...',
        'batchQueue.editOptionsTitle': 'Edit options for {{file}}',
        'batchQueue.editOptionsSave': 'Save changes',
        'errorBoundary.title': 'Something went wrong',
        'errorBoundary.description': 'An unexpected error occurred.',
        'errorBoundary.tryAgain': 'Try Again',
        'imageCompress.selectedImage': 'Selected image: {{file}}',
        'audioExtract.selectedVideo': 'Selected video: {{file}}',
        'remux.thumbnailMode': 'Embedded as {{mode}}',
        'remux.thumbnailAttached': 'attached picture',
        'remux.thumbnailDisposition': 'attached_pic cover stream',
        'remux.thumbnailUnsupported': '{{container}} cannot store cover art. Switch to MKV, WebM, MP4, or MOV to attach a thumbnail.',
        'remux.chaptersUnsupported': '{{container}} does not store chapter metadata; chapters will be dropped.',
        'mediaInfo.exifData': 'EXIF Data',
        'mediaInfo.noExif': 'No EXIF data found',
        'mediaInfo.tagKeys.encoder': 'Encoder',
        'mediaInfo.dispositionFlags.default': 'Default',
        'mediaInfo.dispositionFlags.forced': 'Forced',
        'mcpViews.common.fileCount': '{{count}} files',
        'mediaInfo.video': 'Video',
        'mediaInfo.audio': 'Audio',
        'mediaInfo.subtitle': 'Subtitle',
        'closeConfirm.title': 'Close EncodeX?',
        'closeConfirm.message': 'There are jobs in progress or unsaved changes. Closing now will cancel them.',
        'closeConfirm.confirmLabel': 'Close Anyway',
        'closeConfirm.cancelLabel': 'Cancel',
        'nav.blip.converting': 'Converting',
        'nav.blip.extracting': 'Extracting audio',
        'nav.blip.cutting': 'Cutting video',
        'nav.blip.paused': 'Paused',
        'nav.blip.starting': 'Starting',
        'footer.downloading': 'Downloading v{{version}} — {{percent}}%',
        'convert.addPreset': 'Add preset filter...',
        'convert.addCustom': 'Add custom',
        'convert.addFilter': 'Add filter',
        'convert.customChainPlaceholder': 'e.g. fps=30, eq=brightness=0.1',
        'convert.chainPreview': 'Preview: -vf {{chain}}',
        'filters.presets.crop': 'Crop',
        'filters.presets.sharpen': 'Sharpen',
        'filters.presets.cropHint': 'Crops the video to the given width, height and offset.',
        'filters.presets.sharpenHint': 'Increases perceived sharpness (unsharp).',
        'logs.auditTitle': 'Operation audit trail',
        'logs.auditCount': '{{count}} operations',
        'logs.auditClear': 'Clear audit trail',
        'logs.auditTier': 'T{{tier}}',
        'logs.auditStatusOk': 'ok',
        'logs.auditStatusFailed': 'failed',
        'copilot.folderFilesCount': '{{name}} ({{count}})',
        'copilot.routingWarning.aiFallback': 'copilot.routingWarning.aiFallback',
        'copilot.routingWarning.uncertainGoal': 'copilot.routingWarning.uncertainGoal',
      };
      // `map[key]` on a plain object reaches Object.prototype for keys like
      // '__proto__' or 'constructor', returning a non-string that then blew up
      // on `.replace`. ownProperty first keeps the lookup on the dictionary.
      let text = Object.prototype.hasOwnProperty.call(map, key) ? map[key] : (opts?.defaultValue as string | undefined) || key;
      if (typeof text !== 'string') text = String(text);
      if (opts) {
        for (const [k, v] of Object.entries(opts)) {
          // The token name is interpolated into a RegExp, so it must be escaped.
          // Without this, a key containing a metacharacter ('(') either throws
          // an unterminated-group SyntaxError or silently matches nothing.
          const token = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          text = text.replace(new RegExp(`{{\\s*${token}\\s*}}`, 'g'), String(v));
        }
      }
      return text;
    },
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
  initReactI18next: { type: '3rdParty', init: vi.fn() },
}));

const EMPTY_MEDIA_INFO = { file: '', format: '', size: 0, duration: 0, bitrate: '', streams: [] };

Object.defineProperty(globalThis, 'electronAPI', {
  value: {
    getPathForFile: vi.fn(() => ''),
    selectFile: vi.fn().mockResolvedValue(null),
    selectFiles: vi.fn().mockResolvedValue([]),
    selectFolderFiles: vi.fn().mockResolvedValue({ folder: null, files: [] }),
    getBmfStatus: vi.fn().mockResolvedValue({ available: true, missing: [] }),
    copilotPlan: vi.fn().mockResolvedValue({
      goal: '',
      actions: [],
      skips: [],
      rationale: [],
      notes: [],
      plan: { isoPercent: 0, quantiles: [], minSavings: 0, files: [] },
      isEstimated: true,
    }),
    expandPaths: vi.fn().mockResolvedValue([]),
    selectOutput: vi.fn().mockResolvedValue(null),
    selectDirectory: vi.fn().mockResolvedValue(null),
    getOutputFolder: vi.fn().mockResolvedValue(''),
    getDefaultOutputFolder: vi.fn().mockResolvedValue(''),
    setOutputFolder: vi.fn().mockImplementation((folder) => Promise.resolve(folder)),
    getMediaInfo: vi.fn().mockResolvedValue(EMPTY_MEDIA_INFO),
    getImageInfo: vi.fn().mockResolvedValue(null),
    getImagePreview: vi.fn().mockResolvedValue(null),
    getImageFileInfo: vi.fn().mockResolvedValue(null),
    getVideoPreview: vi.fn().mockResolvedValue(null),
    getCapabilities: vi.fn().mockResolvedValue(null),
    automationList: vi.fn().mockResolvedValue([]),
    automationGet: vi.fn().mockResolvedValue(null),
    automationSave: vi.fn().mockImplementation((definition) => Promise.resolve(definition)),
    automationDelete: vi.fn().mockResolvedValue(false),
    automationDuplicate: vi.fn().mockResolvedValue(null),
    automationImport: vi.fn().mockResolvedValue(null),
    automationExport: vi.fn().mockResolvedValue(null),
    automationStart: vi.fn().mockResolvedValue('run-mock'),
    automationCancel: vi.fn().mockResolvedValue(true),
    onAutomationStatus: vi.fn(() => vi.fn()),
    onAutomationProgress: vi.fn(() => vi.fn()),
    onAutomationEvent: vi.fn(() => vi.fn()),
    convertFile: vi.fn().mockResolvedValue(undefined),
    historyList: vi.fn().mockResolvedValue([]),
    historyGetThumbnail: vi.fn().mockResolvedValue(null),
    historyClear: vi.fn().mockResolvedValue(undefined),
    historyRemove: vi.fn().mockResolvedValue(false),
    pauseConversion: vi.fn().mockResolvedValue(undefined),
    resumeConversion: vi.fn().mockResolvedValue(undefined),
    cancelConversion: vi.fn().mockResolvedValue(undefined),
    queueAdd: vi.fn().mockResolvedValue(''),
    queueRemove: vi.fn().mockResolvedValue(undefined),
    queueList: vi.fn().mockResolvedValue([]),
    queueGetState: vi.fn().mockResolvedValue({ paused: false, concurrency: 1 }),
    queueCancelAll: vi.fn().mockResolvedValue(undefined),
    queueClearCompleted: vi.fn().mockResolvedValue(0),
    queueSetConcurrency: vi.fn().mockResolvedValue(undefined),
    queueSetWhenDone: vi.fn().mockResolvedValue(undefined),
    queueMoveTo: vi.fn().mockResolvedValue(true),
    queueUpdateOptions: vi.fn().mockResolvedValue(false),
    queueStart: vi.fn().mockResolvedValue(undefined),
    queuePause: vi.fn().mockResolvedValue(undefined),
    queueResume: vi.fn().mockResolvedValue(undefined),
    queueExport: vi.fn().mockResolvedValue(0),
    queueImport: vi.fn().mockResolvedValue(0),
    onQueueMoved: vi.fn(() => vi.fn()),
    muxQueueAdd: vi.fn().mockResolvedValue(''),
    muxQueueRemove: vi.fn().mockResolvedValue(undefined),
    muxQueueList: vi.fn().mockResolvedValue([]),
    muxQueueGetState: vi.fn().mockResolvedValue({ paused: false, concurrency: 1 }),
    muxQueueStart: vi.fn().mockResolvedValue(undefined),
    muxQueuePause: vi.fn().mockResolvedValue(undefined),
    muxQueueResume: vi.fn().mockResolvedValue(undefined),
    muxQueueCancelAll: vi.fn().mockResolvedValue(undefined),
    muxQueueClearCompleted: vi.fn().mockResolvedValue(0),
    muxQueueSetConcurrency: vi.fn().mockResolvedValue(undefined),
    muxQueueMoveTo: vi.fn().mockResolvedValue(true),
    onMuxQueueAdded: vi.fn(() => vi.fn()),
    onMuxQueueRemoved: vi.fn(() => vi.fn()),
    onMuxQueueStatusChange: vi.fn(() => vi.fn()),
    onMuxQueueProgress: vi.fn(() => vi.fn()),
    onMuxQueueCancelled: vi.fn(() => vi.fn()),
    onMuxQueueMoved: vi.fn(() => vi.fn()),
    revealFile: vi.fn().mockResolvedValue(undefined),
    playerOpen: vi.fn().mockResolvedValue(undefined),
    playerSeek: vi.fn().mockResolvedValue(undefined),
    playerClose: vi.fn().mockResolvedValue(undefined),
    playerGetFrame: vi.fn().mockResolvedValue(null),
    onPlayerError: vi.fn().mockReturnValue(vi.fn()),
    extractWaveform: vi.fn().mockResolvedValue(null),
    extractThumbnails: vi.fn().mockResolvedValue(null),
    windowMinimize: vi.fn(),
    windowMaximizeToggle: vi.fn(),
    windowClose: vi.fn(),
    windowCloseConfirmed: vi.fn(),
    rejectTerms: vi.fn(),
    onWindowCloseRequested: vi.fn(() => vi.fn()),
    windowSetAlwaysOnTop: vi.fn(),
    setLaunchAtLogin: vi.fn(),
    monitoringGetState: vi.fn().mockResolvedValue({ enabled: true, backend: 'noop' }),
    monitoringSetEnabled: vi.fn().mockResolvedValue({ enabled: true, backend: 'noop' }),
    analyticsGetState: vi.fn().mockResolvedValue({ enabled: true, backend: 'noop' }),
    analyticsSetEnabled: vi.fn().mockResolvedValue({ enabled: true, backend: 'noop' }),
    analyticsTrackEvent: vi.fn().mockResolvedValue(undefined),
    analyticsCaptureException: vi.fn().mockResolvedValue(undefined),
    analyticsGetPosthogConfig: vi
      .fn()
      .mockResolvedValue({ projectToken: 'phc_test', host: 'https://us.i.posthog.com', surveysEnabled: false }),
    mcpGetSettings: vi.fn().mockResolvedValue({ enabled: false, port: 8765, token: '' }),
    mcpSetSettings: vi.fn().mockImplementation((settings) => Promise.resolve(settings)),
    mcpUiCallTool: vi.fn().mockResolvedValue({ content: [], structuredContent: {} }),
    mcpUiListViews: vi.fn().mockResolvedValue([]),
    aiGetSettings: vi.fn().mockResolvedValue({
      providerId: 'rules',
      model: '',
      hasKey: false,
      keyHint: '',
      storedInsecurely: false,
      encryptionAvailable: true,
      connected: false,
    }),
    aiSetSettings: vi.fn().mockImplementation((update) =>
      Promise.resolve({
        providerId: update?.providerId ?? 'rules',
        model: update?.model ?? '',
        hasKey: false,
        keyHint: '',
        storedInsecurely: false,
        encryptionAvailable: true,
        connected: false,
      }),
    ),
    aiResetSettings: vi.fn().mockResolvedValue({
      providerId: 'rules',
      model: '',
      hasKey: false,
      keyHint: '',
      storedInsecurely: false,
      encryptionAvailable: true,
      connected: false,
      selectedProviderId: 'rules',
    }),
    aiConnectTest: vi.fn().mockResolvedValue({ ok: false, message: '' }),
    aiListModels: vi.fn().mockResolvedValue({ ok: true, models: [] }),
    onWindowMaximizedChange: vi.fn(() => vi.fn()),
    onConversionProgress: vi.fn(() => vi.fn()),
    onQueueAdded: vi.fn(() => vi.fn()),
    onQueueRemoved: vi.fn(() => vi.fn()),
    onQueueStatusChange: vi.fn(() => vi.fn()),
    onQueueProgress: vi.fn(() => vi.fn()),
    onQueueCancelled: vi.fn(() => vi.fn()),
    onHistoryUpdated: vi.fn(() => vi.fn()),
    onPlayerFrame: vi.fn(() => vi.fn()),
    onPlayerAudio: vi.fn(() => vi.fn()),
    onLogMessage: vi.fn(() => vi.fn()),
    onAuditEntry: vi.fn(() => vi.fn()),
    openLogsWindow: vi.fn(),
    onLogsWindowState: vi.fn(() => vi.fn()),
    logsGetHistory: vi.fn().mockResolvedValue([]),
    logsPublishEntries: vi.fn(),
    logsClear: vi.fn(),
    onLogsCleared: vi.fn(() => vi.fn()),
    isStoreManagedBuild: vi.fn().mockReturnValue(false),
    checkForUpdates: vi.fn().mockResolvedValue(undefined),
    downloadUpdate: vi.fn().mockResolvedValue(undefined),
    installUpdate: vi.fn().mockResolvedValue(undefined),
    cancelDownload: vi.fn().mockResolvedValue(undefined),
    openReleaseNotes: vi.fn().mockResolvedValue(undefined),
    scheduleInstallOnRestart: vi.fn().mockResolvedValue(undefined),
    cancelRestartInstall: vi.fn().mockResolvedValue(undefined),
    getPendingInstall: vi.fn().mockResolvedValue(null),
    captureDevScreenshot: vi.fn().mockResolvedValue(null),
    onUpdateAvailable: vi.fn(() => vi.fn()),
    onUpdateNotAvailable: vi.fn(() => vi.fn()),
    onUpdateProgress: vi.fn(() => vi.fn()),
    onUpdateDownloaded: vi.fn(() => vi.fn()),
    onUpdateError: vi.fn(() => vi.fn()),
  },
  writable: true,
});

// Must run after the electronAPI stub is in place so a failure while building
// it is still attributed to the test that provoked it.
registerCrashAssertions();
