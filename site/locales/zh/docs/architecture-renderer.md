# Renderer、状态与子系统

<!-- drift: audio-codecs=27 copilot-operations=13 locales=56 renderer-pages=15 renderer-stores=25 renderer-components=104 error-codes=29 -->

## Renderer 架构

### 渲染树

全部十五个页面都通过动态 `import()` 进行代码分割，并在每页的 `ErrorBoundary` 下加载。页面代码块加载期间，路由会显示该页面自己的加载骨架： <!-- drift: renderer-pages=15 -->

| 页面            | 路由           | 用途                                                           |
| --------------- | -------------- | -------------------------------------------------------------- |
| Dashboard       | `/`            | 快速操作卡片                                                    |
| Convert         | `/convert`     | 媒体转换表单（编解码器、比特率、缩放、hwaccel 等）              |
| MediaInfo       | `/media-info`  | 探测 + 每流详情表                                               |
| ImageCompress   | `/image-compress` | 图像压缩 + EXIF + 直方图                                     |
| AudioExtract    | `/audio-extract` | 将音轨提取为 27 种编解码器中的任意一种                        |
| VideoCut        | `/video-cut`   | 播放器 + 可缩放时间线 + 修剪                                    |
| Remux           | `/remux`       | 流复制方式更改容器 + 添加流/章节                                 |
| Demux           | `/demux`       | 按流提取，可选按类型转换                                         |
| BatchQueue      | `/batch`       | 队列管理（添加/移除/全部取消）                                   |
| Workflows       | `/workflows`   | 可视化流水线编辑器（节点面板、画布、检查器、运行面板）—— 由 `workflows_page` 开关控制 |
| Copilot         | `/copilot`     | 自然语言规划，可选 AI 提供方                                     |
| Logs            | `/logs`        | 实时日志查看器，带级别过滤、搜索、导出与独立窗口                  |
| History         | `/history`     | 可浏览的操作历史，带搜索、筛选与详情                              |
| Settings        | `/settings`    | 主题、遥测、MCP 服务器、AI 提供方、hwaccel                       |
| About           | `/about`       | 应用信息、致谢、"检查更新"按钮                                   |

### Hooks

- `useConversion` — 从 Convert 页面编排一次转换。
- `useMediaTask` — 共享生命周期（订阅 `onConversionProgress` -> 运行任务 -> `COMPLETED_PROGRESS` 或 `showError`）。一个 `useRef` 门控会丢弃过期运行的进度事件。
- `useErrorHandler` — 错误处理工具。
- `useFormErrors` — 字段级验证错误。
- `useCapabilities` — 获取编码器能力并对编解码器选择器应用编码器类型 / hwaccel 过滤。
- `useWorkflows` — Workflows 编辑器的唯一操作入口：图编辑、校验、库 IPC、运行的启动/取消/重跑、媒体探测以及进度事件订阅。

## 状态管理

Zustand store 位于 `src/renderer/stores/`：

| Store             | 职责                                                                |
| ----------------- | ------------------------------------------------------------------- |
| `conversionStore` | 转换表单状态                                                        |
| `audioExtractStore` | 音频提取表单状态                                                   |
| `errorStore`      | `currentError` + `errorHistory`（上限 50）、`showError`、`showErrorMessage`、清除动作 |
| `queueStore`      | 从主进程事件镜像批处理队列任务                                       |
| `workflowStore`   | 当前 workflow 定义、图编辑、校验、后端可用性、运行历史与每个节点的状态 |
| `settingsStore`   | 设置 + `localStorage` 持久化（`encodex-theme` 等）                   |
| `logStore`        | 聚合日志条目（上限 2000）、过滤状态、下载                            |
| `historyStore`    | 操作历史条目、查询/筛选状态、选中条目、缩略图缓存                     |
| `toastStore`      | Toast 队列                                                          |
| `updateStore`     | 更新生命周期状态（check, available, downloading, downloaded, restart-scheduled, error） |
| `remuxStore`      | Remux 计划（目标容器、添加的流、章节、封面、同步）               |
| `demuxStore`      | Demux 流选择和按类型的转换选项                                   |
| `copilotChats`    | 已保存的 Copilot 对话和计划历史                                  |
| `aiSettingsStore` / `aiConnectionStore` | AI 提供方设置和连通性探测状态              |
| `profileStore`    | 内置/自定义配置文件选择和最近使用的配置文件                       |
| `termsStore`      | 条款与条件接受状态                                               |
| `auditStore`      | 从主进程流式传入的变更操作审计条目                               |

Store 是 UI 状态变更的唯一位置；组件通过 `useXStore(selector)` 订阅。

## Copilot 与 AI

Copilot 页面（`pages/Copilot.tsx`）会将针对文件和文件夹的自然语言目标转换为可供审阅的计划。计划支持 13 种操作：六种由队列支持（`convert`、`remux`、`demux`、`extract_audio`、`compress_image`、`cut`），以及七种只读的媒体智能操作（`analyze`、`transcribe`、`summarize`、`chapters`、`search_transcript`、`translate`、`find_similar`）。规划默认使用确定性的离线 `rules` 引擎，也可以选择 `openai`、`anthropic`、`gemini` 或 `local` 提供方。提交计划会复用批处理队列；只读结果保留在面板中。API 密钥会发送到主进程，加密后存储，且永远不会返回给 renderer——设置中只显示是否存在密钥以及脱敏提示。

## 批处理队列

`src/main/queue/job-queue.ts` 是一个扩展了 `EventEmitter` 的并发上限 FIFO 处理器：

- `addJob` 分配一个 `randomUUID`，推入一个 `QueueJob`（状态 `QUEUED`，进度 0），发出 `added` 并触发 `processNext()`。
- `processNext()` 是唯一启动任务的位置：只要在途转换少于 `concurrency` 个（由 `activeJobs` 跟踪），它就会启动新的 `QUEUED` 任务，因此最多有 `concurrency`（1–4）个任务并行运行。每个启动的任务切换为 `RUNNING`，从工厂获取 transcoder，并接好 `progress`/`error`/`end`；进入终止状态后释放该任务的槽位，由 `processNext()` 补充。运行中更改并发上限会补充当前排队的槽位。
- `cancelJob` 取消某任务的 transcoder 并将其移除；`cancelAll` 取消所有活跃的 transcoder、清空队列并发出 `cancelled`。队列还支持暂停/恢复、move-to 重排序、排队任务的选项编辑、导出/导入、清除已完成任务、完成后电源操作，以及到 `queue-state.json` 的持久化存储（`src/main/queue/persistence.ts`）。

IPC 层（`ipc/queue.ts`）仅通过 `queue-added`、`queue-removed`、`queue-status-change`、`queue-progress` 和 `queue-cancelled` 将队列事件转发给 renderer，`queueStore` 将其镜像为 React 状态。

## 🔀 Workflows 编辑器

`pages/Workflows.tsx` 在 `ReactFlowProvider` 中渲染 `/workflows` 路由。`components/workflows/` 提供 `WorkflowToolbar`（库、保存、运行/取消）、`WorkflowNodePalette`（拖拽来源）、`WorkflowNodeLibrary`（已保存的定义）、`WorkflowCanvas`（使用自定义 `WorkflowEdge` 的 React Flow 画布）、`nodes/` 下的节点渲染器（`InputNode`、`OperationNode`、`OutputNode`，以及共用的 `WorkflowNodeCard` 与 `WorkflowNodeStatus`）、`WorkflowInspector`（节点选项与后端）、`WorkflowDetailPanel`（选中节点的详情）、`fields/` 下按节点划分的属性表单（转码、提取音频、剪辑、remux、demux、图像压缩以及共用的 `WorkflowStreamPicker`）、`WorkflowRunPanel`（节点时间线、节点徽标、运行控制台、重跑与运行时输入覆盖）以及 `WorkflowLibraryDrawer`。

模型共有八种节点类型 —— `input`、`transcode`、`extractAudio`、`cut`、`remux`、`demux`、`compressImage`、`output` —— 其中六种可执行。旧的 "stage" 节点类型已不存在：输入与输出之间的每一步都是操作节点。

`hooks/useWorkflows.ts` 用校验和 bridge 调用包装 `workflowStore` 的编辑，把失败转换为 toast/应用错误，并订阅 `onWorkflowStatus` / `onWorkflowProgress` / `onWorkflowEvent`。尚未在本地注册的运行，其进度会被缓冲（按运行和按运行 id 双重限额），并在 `startRun` 创建运行记录时清空。`probeInput` 调用 `getMediaInfo` 推断媒体类型以动态过滤可用操作，当 `getBmfStatus()` 报告工具缺失时会禁用 BMF。

`stores/workflowStore.ts` 保存当前定义、脏状态、校验问题、后端可用性，以及一份带每节点状态映射的有界运行历史；`updateRun()` 把每个 `WorkflowProgressEvent` 折叠进该状态。定义本身保存在主进程，而不是 `localStorage`。

## 视频播放器

Video Cut 页面的播放器构建于 `FrameDecoder`（`src/main/player/frame-decoder.ts`）之上，它以两条输出管道启动 FFmpeg：

```
FFmpeg: input (with -re realtime and -copyts)
  -> video: -map 0:v:0 -f rawvideo -pix_fmt rgb24 -s {w}x{h} -an -sn -dn -> pipe:1 (stdout)
  -> audio: -map 0:a:0 -f s16le -ac {channels} -ar {sampleRate} -> pipe:3 (extra stdio fd)
  -> frame timestamps parsed from the -vf showinfo log on stderr (pts_time)
```

- 视频帧从 rawvideo 流（`宽 x 高 x 3` 字节）重组，并与从 stderr 解析出的 `pts_time` 值匹配。如果时间戳停滞，紧急刷新会以单调 PTS 估计值发出帧，确保播放永不永久阻塞。
- 音频以固定大小的 S16LE 块发出（按请求采样率约 50 ms，默认 48 kHz / 2 声道）。
- `seek()` 杀死并在新时间戳处重启解码器。一个共享的 `generation` 计数器在 open/seek 时递增；携带过期 generation 的帧会被 renderer 丢弃。
- `ipc/player.ts` 运行**两个**解码器（视频 + 音频），使一个流上的背压不会阻塞另一个流，限制解码分辨率，并通过 `player-frame` / `player-audio` 转发帧/块。
- renderer（`components/MediaPlayer.tsx`）将帧绘制到 HTML Canvas，并将转换为浮点的 PCM 送入 Web Audio API，实现基于时钟的 A/V 同步、seek 合并和停滞检测。

## 时间线媒体

`timeline/timeline-media.ts` 为 Video Cut 页面的可缩放时间线提供支持：

- **波形** — 以 8 kHz 解码所选音频流，并在 30 秒窗口上计算最小/最大振幅 bucket（40/s，最多 24,000 个 bucket）。提取被拆分为并行的 FFmpeg 片段，片段之间的空隙通过插值填补（`fillWaveformGaps`），所有启动都经过全局 `MAX_CONCURRENT_FFMPEG` 槽位池限流。
- **缩略图拼图** — 将最多 100 张缩略图（160x90）解码为单个 PNG 拼图（10 列），然后 base64 编码为一个 `data:` URL。PNG 编码在进程内完成（`crc32`、`pngChunk`、`encodePng`），因此无需图像库。

renderer（`components/VideoTimeline.tsx`）将波形 + 拼图渲染为可缩放、可拖动浏览的条带，带有保留/变暗遮罩和拖拽修剪手柄。

## 图像处理

`src/main/image-*.ts` 各模块服务于 Image Compress 页面：

- `image-info.ts` — 通过 `exifr` 提取 EXIF，并将图像通过 FFmpeg 管道送入原始像素数据以计算 RGB + luma 直方图。
- `image-preview.ts` — 生成缩小的 base64 预览。
- `image-file-info.ts` — 读取尺寸和文件大小。
- `video-preview.ts` — 为视频文件生成单帧缩略图。

图像*压缩本身*只是一次转换：Image Compress 页面构建一个 `ConversionOptions`（codec、qscale、scale）并通过与视频/音频相同的 transcoder 管道运行，但限定于图像编解码器。

## 错误处理

错误系统（`src/shared/errors.ts`）定义了 29 个类型化代码 <!-- drift: error-codes=29 --> — `FILE_NOT_FOUND`、`FFMPEG_NOT_FOUND`、`FFPROBE_NOT_FOUND`、`CONVERSION_FAILED`、`INVALID_FORMAT`、`PROBE_FAILED`、`QUEUE_ERROR`、`PLAYER_ERROR`、`CANCELLED`、`BMF_NOT_AVAILABLE`、`OUTPUT_NOT_SPECIFIED`、`INPUT_NOT_SPECIFIED`、`OUTPUT_EXISTS`、`INVALID_QUEUE_FILE`、`INVALID_WORKFLOW_FILE`、`FILTERS_REQUIRE_RE_ENCODE`、`INVALID_VIDEO_FILTERS`、`STREAM_NOT_FOUND`、`INCOMPATIBLE_CONTAINER`、`AUXILIARY_INPUT_NOT_FOUND`、`PERMISSION_DENIED`、`OPERATION_TIMED_OUT`、`UNSAFE_ARGUMENTS`、`TRANSCRIPTION_UNAVAILABLE`、`TRANSLATION_UNAVAILABLE`、`AI_NOT_CONFIGURED`、`AI_CONNECTOR_FAILED`、`AI_RESPONSE_INVALID`、`UNKNOWN` — 每个都有默认的用户可见消息。

流程始终相同：

```mermaid
flowchart TD
    T["throw new Error(...)"] --> F["formatError(err)<br/>shared/errors.ts"]
    F -->|"normalizes to AppError with code / message / detail / timestamp<br/>infers code from message keywords or system errno (ENOENT, EACCES, ...)"| S["errorStore.showError()<br/>stores in currentError + errorHistory (cap 50)"]
    S --> SN["ToastContainer<br/>unified toast viewport, 4s default"]
    S --> BA["ErrorBanner<br/>inline per-page, closable"]
    S --> BO["ErrorBoundary<br/>React crash catch-all,<br/>nested per-page + per-component"]
```

IPC 处理器用 `try/catch` 包裹每个操作并重新抛出 `formatError(err)`，因此错误码能够跨越进程边界，renderer 总是收到类型化的 `AppError`。

## 日志记录

带时间戳的 `Logger`（`src/shared/logger.ts`）在所有进程中使用，每行日志都从共享模板常量生成（`log-constants.ts`），确保字符串一致且可搜索。

两个进程并不共享内存，因此 `src/main/logs/log-hub.ts` 是唯一的交汇点：一个有界的内存环形缓冲区（2000 条），条目形如 `{ timestamp, level, text, source, seq }`，每条日志都要经过它。

- 主进程把自己的 `console` 输出发布到该中心（`index.ts` 中的 `patchConsole`）。
- renderer 也把自己的控制台输出镜像到该中心（`src/renderer/logs/detached.ts`），它同时用中心的历史为窗口的 store 预置数据并保持其同步。
- 每条日志都会获得单调递增的 `seq`，因此消费方可以给来自多个来源的日志排序，并丢弃已经应用过的条目。
- `src/main/logs/logs-window.ts` 管理一个独立的 Logs 窗口，它以 `detached=1` 标记加载同一个 renderer bundle 并订阅该中心；`src/main/ipc/logs.ts` 提供相应处理器。

不会向磁盘写入任何内容 —— 日志只存在于内存中。

Logs 页面（`pages/Logs.tsx`）提供级别过滤（DEBUG/INFO/WARN/ERROR）、自由文本搜索、同时清空共享历史的清除按钮、可见条目的 `.txt` 导出、独立窗口按钮以及审计面板。快捷键：`Ctrl+L`（聚焦 Logs 页面）、`Ctrl+Shift+D`（分离窗口）和 `F`（搜索）。

## 可观测性

可观测性是主进程的职责；renderer 从不持有任何凭据。

- `src/main/analytics/posthogMainProvider.ts` 是唯一构造 PostHog 客户端的模块。它同时负责异常捕获、AI Observability，并通过 OpenTelemetry OTLP 导出器把应用日志导出到 `<POSTHOG_HOST>/i/v1/logs`。
- `src/renderer/analytics/posthogRendererProvider.ts` 仅通过 IPC 转发 —— 项目 token 永远不会到达 renderer。
- 原先的 `src/main/monitoring/`、`src/renderer/monitoring/` 和 `src/shared/monitoring/` 目录树、`MONITORING_*` IPC 通道以及 `userData/monitoring-consent.json` 文件都已消失；`src/` 中不再有任何 Sentry 或 Aptabase 代码。
- 特性开关（`workflows_page`、`analytics_group_gate`）在主进程中求值，并通过分析桥暴露给 renderer；只有 `workflows_page` 开启时才会出现 Workflows 页面。

## 国际化与 RTL

- i18next 在 `renderer/i18n/config.ts` 中初始化，共 56 个 locale。
- `DirectionProvider`（带 `stylis-plugin-rtl` 的 Emotion 缓存）为阿拉伯语和希伯来语 locale（`ar-SA`、`ar-AE`、`ar-JO`、`he-IL`）将布局切换为 RTL。
- `useLanguageDirection` 检测当前 locale 的方向；应用方向由此推导，并在语言切换时自动切换。
- `localeMeta.ts` 为 `LanguageMenu` 保存 locale 元数据和旗帜。

## 主题

- `ColorModeContext` 提供跟随系统的深色/浅色模式及手动切换；偏好持久化到 `localStorage` 的 `encodex-theme` 键下。
- `theme.ts` 定义 MUI 浅色/深色主题；`colors.ts` 保存共享调色板。
- 样式使用 Emotion（MUI 默认引擎），各组件样式常量提取到 `renderer/styles/`。

## 关键数据流参考

### 转换（GUI）

```mermaid
flowchart LR
    A["React page"] --> B["Zustand store"] --> C["electronAPI.convertFile"] --> D3["ipcMain.handle(convert-file)"] --> E["factory.createTranscoder(type)"] --> F["ITranscoder.convert()"] --> G["FFmpeg process"] --> H["progress events"] --> I["send(conversion-progress)"] --> J["onConversionProgress"] --> K["useMediaTask"] --> L["ProgressBar"]
```

### 批处理队列

```mermaid
flowchart LR
    A["QueueJob card"] --> B["electronAPI.queueAdd"] --> C["JobQueue.addJob"] --> D4["processNext()"] --> E["transcoder.convert()"] --> F["progress / end / error events"] --> G["queue events"] --> H["IPC events"] --> I["queueStore"] --> J["QueueJobCard"]
```

### 视频播放

```mermaid
flowchart LR
    A["VideoCut page"] --> B["playerOpen"] --> C["FrameDecoder.spawnFfmpeg<br/>video pipe:1 + audio pipe:3"] --> D5["frame / audio events"] --> E["send(player-frame / player-audio)"] --> G["onPlayerFrame / onPlayerAudio"] --> H["MediaPlayer<br/>Canvas + Web Audio,<br/>A/V sync"]
```

### 时间线

```mermaid
flowchart LR
    A["VideoCut page"] --> B["extractWaveform + extractThumbnails"] --> C["timeline-media.ts<br/>parallel FFmpeg segments, throttled"] --> D6["WaveformData / ThumbnailStrip"] --> E["VideoTimeline.tsx<br/>zoom / trim / scrub"]
```

### 应用内更新

```mermaid
flowchart LR
    A["About page"] --> B["updateStore.checkForUpdates"] --> C["electronAPI.checkForUpdates"] --> D7["updater.ts fetches GitHub Releases API"] --> E7["compares semver precedence incl. pre-release identifiers"] --> F7["send(update-available / update-not-available)"] --> G7["updateStore"] --> H7["UpdateDialog"] --> I7["downloadUpdate -> installer to temp dir, verify GitHub digest when present"] --> J7["send(update-progress) -> percent / transferred / total"] --> K7["send(update-downloaded) -> Install & Restart or Install on Restart"] --> L7["installUpdate -> shell.openPath(installer) + app.quit()"]
```
