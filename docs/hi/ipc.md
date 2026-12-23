# IPC चैनल

<!-- drift:ipc-channels=135 -->

सभी IPC चैनल नाम `src/shared/ipc-channels.ts` में `IPC` कॉन्स्टेंट ऑब्जेक्ट पर सेंट्रली डिफ़ाइन होते हैं। मुख्य प्रोसेस `src/main/ipc/handlers.ts` के माध्यम से हैंडलर्स रजिस्टर करती है, और preload स्क्रिप्ट (`src/preload/index.ts`) renderer के लिए एक curated `window.electronAPI` API expose करती है।

## Request/response channels

Renderer -> main, `ipcRenderer.invoke` के माध्यम से; handler promise return करता है।

| Channel | Arguments | Returns |
| ------- | --------- | ------- |
| `select-file` | `filters?` | `string \| null` |
| `select-folder-files` | — | `string[]` |
| `select-output` | — | `string \| null` |
| `expand-paths` | `paths` | `string[]` |
| `output-folder-get` | — | `string` (प्रभावी वैश्विक आउटपुट फ़ोल्डर) |
| `output-folder-default` | — | `string` (प्लेटफ़ॉर्म मीडिया फ़ोल्डर और `EncodeX`) |
| `output-folder-set` | `folder` (`''` डिफ़ॉल्ट बहाल करता है) | `string` (साफ़ किया गया सहेजा हुआ फ़ोल्डर) |
| `convert-file` | `input, output, options, transcoderType` | `void` |
| `pause-conversion` | — | `void` |
| `resume-conversion` | — | `void` |
| `cancel-conversion` | — | `void` |
| `get-media-info` | `filePath, transcoderType` | `MediaInfo` |
| `get-bmf-status` | — | `BmfStatus` |
| `copilot-plan` | `CopilotPlanRequest` | `CopilotPlan` |
| `queue-add` / `queue-remove` / `queue-clear-completed` / `queue-cancel-all` | job id(s) / – | Updated queue state |
| `queue-start` / `queue-pause` / `queue-resume` | – | Updated queue state |
| `queue-move-to` | `(id, index)` | Updated order |
| `queue-update-options` | `(id, options)` | Updated job |
| `queue-export` | — | `number` (निर्यात की गई संख्या) |
| `queue-import` | – | `number` (आयात की गई संख्या) |
| `queue-reveal` | `filePath` | `void` |
| `queue-set-concurrency` | `concurrency` | `void` |
| `queue-set-when-done` | `action` | `void` |
| `check-for-updates` / `download-update` / `install-update` / `cancel-download` | – | Update state transition |
| `open-release-notes` | `(url?)` | Opens browser |
| `schedule-install-on-restart` | `installerPath, version` | `void` |
| `cancel-install-on-restart` | — | `void` |
| `get-pending-install` | — | `PendingInstall \| null` |
| `analytics-get-state` | — | `{ enabled, backend }` |
| `analytics-set-enabled` | `enabled` | `{ enabled, backend }` |
| `analytics-track-event` | `event` | `void` |
| `analytics-capture-exception` | `payload` | `void` |
| `analytics-get-posthog-config` | — | `{ projectToken?, host? }` |
| `logs-history` | — | `LogEntry[]` (बफ़र्ड इतिहास) |
| `workflow-list` | — | `WorkflowDefinition[]` |
| `workflow-get` | `id` | `WorkflowDefinition \| null` |
| `workflow-save` | `definition` | `WorkflowDefinition` |
| `workflow-delete` | `id` | `boolean` |
| `workflow-duplicate` | `{ id, name? }` | `WorkflowDefinition \| null` |
| `workflow-import` | — | `WorkflowDefinition \| null` |
| `workflow-export` | `id` | `string \| null` |
| `workflow-start` | `WorkflowStartRequest` | `string` (run id) |
| `workflow-cancel` | `{ runId }` | `boolean` |
| `mcp-settings-get` | — | `McpSettings` |
| `mcp-settings-set` | `settings` | `McpSettings` |
| `ai-settings-get` | — | `AiSettingsView` |
| `ai-settings-set` | `update` | `AiSettingsView` |
| `ai-connect-test` | `candidate?` | `AiConnectTestResult` |
| `ai-models-list` | `candidate?` | `AiModelsListResult` |
| `dev-capture-screenshot` | — | `string` (PNG path) |

## Send-only channels

Renderer -> main, fire-and-forget `ipcRenderer.send` के माध्यम से।

| Channel | Purpose |
| ------- | ------- |
| `window-minimize` / `window-maximize-toggle` / `window-close` | Custom title bar controls |
| `window-set-always-on-top` | Toggle pin state |
| `terms-reject` | Terms & Conditions अस्वीकार करना |
| `logs-window-open` | Detached Logs window खोलना |
| `logs-publish` | Renderer लॉग एंट्री मुख्य प्रोसेस लॉग हब में प्रकाशित करना (`LogEntry[]`) |
| `logs-clear` | साझा लॉग इतिहास साफ़ करना |

## Event channels

Main -> renderer, `webContents.send` के माध्यम से; renderer preload wrapper के माध्यम से subscribe करता है जो unsubscribe function return करता है।

| Channel | Payload | Emitted when |
| ------- | ------- | ------------ |
| `conversion-progress` | `ConversionProgress` | Progress ticks during a conversion |
| `log-message` | `LogEntry` | Any process logs through the shared logger |
| `logs-window-state` | `number \| null` | Detached Logs window खुला है (id) या बंद (`null`) |
| `logs-cleared` | – | साझा लॉग इतिहास साफ़ हो गया |
| `workflow-status` | `WorkflowProgressEvent` | Workflow run की स्थिति बदलती है |
| `workflow-progress` | `WorkflowProgressEvent` | Node-स्तर की प्रगति अपडेट |
| `workflow-event` | `WorkflowProgressEvent` | Workflow lifecycle event |
| `audit-entry` | `AuditEntry` | A mutating operation is recorded in the audit trail |
| `queue-added` / `queue-removed` / `queue-status-change` / `queue-progress` / `queue-cancelled` | Job snapshots | Batch queue lifecycle events |
| `player-frame` | Raw video frame + timestamp | Player decoder produces frames |
| `player-audio` | PCM audio chunk | Player decoder produces audio |
| `update-available` / `update-not-available` / `update-progress` / `update-downloaded` / `update-error` | Update payloads | Updater lifecycle |
| `window-close-requested` / `window-confirm-close` | – | Close confirmation flow |

## electronAPI bridge

Preload script केवल निम्नलिखित surface area expose करता है:

- File pickers: `selectFile`, `selectOutput`, `selectFolderFiles`, `expandPaths`
- Media ops: `convertFile`, `getMediaInfo`, `extractWaveform`, `extractThumbnails`, `getBmfStatus`
- Copilot: `copilotPlan(request)`
- Workflows: `workflowList`, `workflowGet`, `workflowSave`, `workflowDelete`, `workflowDuplicate`, `workflowImport`, `workflowExport`, `workflowStart`, `workflowCancel`
- Queue management: `queueAdd`, `queueRemove`, `queueStart`, `queuePause`, `queueResume`, `queueCancelAll`, `queueClearCompleted`, `queueMoveTo`, `queueUpdateOptions`, `queueExport`, `queueImport`, `queueSetConcurrency`, `queueSetWhenDone`
- Window controls: `windowMinimize`, `windowMaximizeToggle`, `windowClose`, `windowSetAlwaysOnTop`
- Event subscriptions: `onConversionProgress`, `onLogMessage`, `onLogsWindowState`, `onLogsCleared`, `onAuditEntry`, `onQueueAdded`, `onQueueRemoved`, `onQueueStatusChange`, `onQueueProgress`, `onQueueCancelled`, `onQueueMoved`, `onPlayerFrame`, `onPlayerAudio`, `onWorkflowStatus`, `onWorkflowProgress`, `onWorkflowEvent`, `onUpdate*`, `onWindowCloseRequested`
- Updates: `checkForUpdates`, `downloadUpdate`, `installUpdate`, `cancelDownload`, `scheduleInstallOnRestart`, `cancelRestartInstall`, `getPendingInstall`, `openReleaseNotes`
- Terms और usage analytics: `rejectTerms()`, `analyticsGetState`, `analyticsSetEnabled`, `analyticsTrackEvent`, `analyticsCaptureException`, `analyticsGetPosthogConfig`
- Logs: `openLogsWindow`, `logsGetHistory`, `logsPublishEntries`, `logsClear`
- MCP और AI settings: `mcpGetSettings`, `mcpSetSettings`, `aiGetSettings`, `aiSetSettings`, `aiConnectTest`, `aiListModels`
- Developer: `captureDevScreenshot()`

हर event subscription cleanup function return करती है जो listener को remove करती है, इसलिए React effects leak-free unsubscribe हो सकते हैं। Renderer types `src/renderer/electron-api.d.ts` में declared हैं और test setup में mirrored stubs के साथ backed हैं।
