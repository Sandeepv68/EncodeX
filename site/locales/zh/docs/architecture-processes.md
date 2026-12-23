# 进程、构建系统与启动

<!-- drift:video-codecs=51 audio-codecs=27 pixel-formats=56 log-constants=599 ipc-channels=135 -->

## 进程模型

### 主进程（`src/main/`）

Node.js 环境。拥有应用生命周期和所有特权能力：

- 创建 splash 窗口和主 `BrowserWindow`，并注册 IPC 处理器（`index.ts`）。
- 承载 CLI 入口点（`cli/`）。
- 解析 FFmpeg/FFprobe 二进制路径并探测编码器能力（`capabilities.ts`、`process-utils.ts`）。
- 实现 transcoder 核心（`transcoders/`）。
- 运行并发上限的批处理队列（1-4 个并行任务）（`queue/job-queue.ts`）。
- 以原子写入加备份的方式持久化版本化的 Workflow 定义（`workflows/store.ts`），并顺序执行编译后的流水线（`workflows/runner.ts`、`workflows/step-executors.ts`），每次运行使用有上限的临时目录（`workflows/temp-files.ts`）、输出冲突策略以及类型化事件总线（`workflows/events.ts`）。运行结束的结果会以 `workflow` 族记录到操作历史中。
- 为内置播放器解码视频帧和音频 PCM（`player/frame-decoder.ts`）。
- 提取波形和缩略图拼图（`timeline/timeline-media.ts`）。
- 读取 EXIF 数据、直方图、图像尺寸和预览（`image-*.ts`、`video-preview.ts`）。
- 承载 Copilot 规划流程和 AI 提供方连接器（`ai/`）、基于 PostHog 的可观测性后端（`analytics/`）、安全策略（`security/`）以及内嵌 MCP 服务器（`mcp/`）。监控子系统已彻底移除：`src/main/monitoring/`、`src/renderer/monitoring/` 和 `src/shared/monitoring/` 目录树、`MONITORING_*` IPC 通道以及 `userData/monitoring-consent.json` 文件均已消失。
- 拥有两个进程共享的内存日志中心（`logs/`）和独立的 Logs 窗口，并把 renderer 的 `console` 输出桥接到其中（`index.ts` 中的 `patchConsole`）。

### Preload 脚本（`src/preload/index.ts`）

在隔离上下文中运行。使用 `contextBridge.exposeInMainWorld('electronAPI', api)` 向 renderer 暴露一个精选的类型化 API。每个方法都是对 `ipcRenderer.invoke`（请求/响应）或 `ipcRenderer.send`（即发即弃）的薄封装，并且每个事件订阅都返回一个移除其监听器的清理函数。Electron 或 Node 的其他任何内容都不会泄漏给 renderer。

### Renderer 进程（`src/renderer/`）

浏览器环境，开发时由 Vite 提供，生产时从 `dist/renderer/index.html` 加载。纯 React — 无 Node API。仅通过 `window.electronAPI`（在 `electron-api.d.ts` 中定义类型）与主进程交互。

### 共享层（`src/shared/`）

纯 TypeScript，被三个进程共同导入。包含 IPC 通道注册表、领域类型、错误系统、logger、常量、编解码器列表、验证辅助函数、日志消息常量、Copilot/AI 契约（`ai/`、`copilot.ts`）、视频滤镜目录（`video-filters.ts`）、remux 工具函数（`remux-utils.ts`）、审计日志契约（`audit.ts`）、Workflow 领域模型（节点类型、校验、编译、限额、schema）、与厂商无关的分析门面（`analytics/`）以及 MCP 配置/UI 契约。由于 `package.json` 未使用独立的包边界，该目录通过各进程根目录的相对导入来引用。

## 构建系统

三个 TypeScript 项目加上 Vite 产生三个输出文件夹：

| 脚本                     | 编译                        | 输出              |
| ------------------------ | --------------------------- | ----------------- |
| `build:renderer`         | `vite build`                | `dist/renderer/`  |
| `build:main`             | `tsc -p tsconfig.main.json` | `dist/main/`      |
| `build:preload`          | `tsc -p tsconfig.preload.json` | `dist/preload/` |

`npm run build` 按顺序运行全部三者。主进程从 `dist/preload/index.js` 加载 preload，并从 `dist/renderer/index.html`（生产）或 Vite 开发服务器（开发，`--dev` 标志或 `NODE_ENV=development`）加载 renderer。

Electron-builder 为 Windows（NSIS）、macOS（DMG）和 Linux（AppImage）打包应用，并将 `ffmpeg-static` 和 `ffprobe-static` 作为 `extraResources` 打包进去，使二进制随应用一起分发。CI 发布工作流通过 `scripts/fetch-media-binaries.mjs` 为每个目标平台/架构下载预构建的二进制。

### 二进制解析

所有 FFmpeg/FFprobe 二进制解析都集中在 `src/main/media-binaries.ts`（`getFfmpegPath` / `getFfprobePath`），由所有 transcoder、帧解码器、timeline media、图像/视频预览以及 CLI 使用。回退链为：

1. **打包后的应用**：作为 `extraResources` 打包在 Electron `resources` 目录下的二进制（`resources/ffmpeg-static/...` 和 `resources/ffprobe-static/...`，后者使用平台/架构特定的子路径）。
2. **未打包（开发/CLI/测试）**：已安装的 `node_modules/ffmpeg-static` 和 `node_modules/ffprobe-static` 二进制（通过每个包 `exports` 映射中的 `import` 键解析，因此也能从 ESM 使用）。
3. 来自 `PATH` 的系统命令（`ffmpeg` / `ffprobe`）。

## 启动序列

1. `main/index.ts` 运行。它在 `isCliMode()` 中检查 `process.argv`。
2. **CLI 模式**（显式 `--cli`、`-h`/`--help`、任意子命令或别名，或 >=2 个非标志位置参数）：不注册任何窗口。在 `app.whenReady()` 时调用 `runCli()` 并以 `SUCCESS` 或 `ERROR` 码退出。
3. **MCP 模式**（`--mcp`）：既不启动窗口也不启动 CLI；运行 stdio MCP 服务器，直到 stdin 关闭。
4. **GUI 模式**：启用 `autoplay-policy` 开关，创建非交互式 splash 窗口（立即显示），然后是无边框主窗口（`show: false`）。
5. `registerIpcHandlers(mainWindow)` 接线所有 IPC 模块，其中包括 `registerWorkflowHandlers`（库 CRUD、导入/导出、启动/取消以及 runner 事件转发）和分析桥接；主窗口订阅共享日志中心，`patchConsole` 替换 `console.*`，使主进程日志通过 `log-message` 通道转发到 renderer。
6. 主窗口在 `ready-to-show` 时显示，此时 splash 被关闭。
7. 生产环境中 renderer 从 `dist/renderer/index.html` 加载；开发环境从 `http://localhost:5173` 加载并打开 DevTools。

## CLI 模式

`src/main/cli/cli.ts` 使用带子命令的 **commander**。当 `runCli()` 执行时：

1. CLI 模式激活后，遗留 shim 将扁平用法（`encodex in.mp4 out.mp4` -> `convert`，`encodex --info in.mp4` -> `info`）映射到匹配的子命令。（`encodex --info in.mp4` 仅有一个位置参数，因此除非同时传入 `--cli`，否则会打开 GUI。）
2. 每个子命令解析自己的选项加上共享全局选项（`--transcoder`、`--theme`、`--verbose`、`--quiet`、`--no-color`、`--json`、`--timeout`）。
3. `info`/`capabilities` 默认打印人类可读表格，加 `--json` 则输出 JSON。
4. `convert`/`compress`/`extract-audio`/`remux`/`demux`/`batch` 构建 `ConversionOptions` 对象并调用 `transcoder.convert(...)`；remux 和 demux 会先构建经过验证的流计划，batch 用内存中的 `JobQueue` 配合 `MultiBar` 驱动。
5. 进度输出到 `stdout`（带看门狗超时），状态/成功行遵循 `--json`/`--quiet`/`--verbose` 路由，进程通过 `mapCliErrorToExitCode` 退出（usage=2，取消=3，未找到=4，超时=5，成功=0）。

CLI 复用与 GUI 完全相同的 transcoder 管道 — 无需维护单独的编码路径。

## Workflow 运行时

Workflow 执行永远不在 renderer 中进行。编辑器编辑一个版本化的 `WorkflowDefinition`；`workflow-save` 通过 `WorkflowStore` 将其持久化到 `userData/workflows/definitions.json`（原子写入加 `.bak` 恢复副本），而 `workflow-start` 则把定义和可选的 `WorkflowRuntime` 覆盖项交给进程级的 `WorkflowRunner`。

IPC 接口位于 `src/main/ipc/workflows.ts`：九个 invoke 通道（`workflow-list`、`workflow-get`、`workflow-save`、`workflow-delete`、`workflow-duplicate`、`workflow-import`、`workflow-export`、`workflow-start`、`workflow-cancel`）和三个 push 通道（`workflow-status`、`workflow-progress`、`workflow-event`）。Workflows 页面由 PostHog 特性开关 `workflows_page` 控制可见性。

```mermaid
flowchart LR
    A["Workflows 页面<br/>useWorkflows + workflowStore"] -->|"workflowSave / workflowStart"| B["preload electronAPI"]
    B --> C["ipc/workflows.ts<br/>zod 校验的处理器"]
    C --> D["WorkflowStore<br/>definitions.json + 备份"]
    C --> E["WorkflowRunner.start<br/>解析 / 编译 / BMF 检查"]
    E --> F["executePlan<br/>有序的 WorkflowStep 列表"]
    F --> G["executeWorkflowStep<br/>每步一个 transcoder 工厂"]
    G --> H["progress / end / error 事件"]
    H --> I["WorkflowEventBus<br/>status / progress / event"]
    I -->|"workflow-status / workflow-progress / workflow-event"| J["useWorkflows.applyRunEvent"]
    J --> K["workflowStore.updateRun<br/>徽标 / 节点时间线 / 运行控制台"]
```

- `parseWorkflowDefinition` 在任何持久化或执行之前强制执行共享限额（节点/边数量、字符串长度、JSON 深度与大小、禁止的键）；`compileWorkflow` 校验图结构，对可执行节点做拓扑排序，解析 <code>&#123;&#123;nodeId.field&#125;&#125;</code> 引用，并为每一步分配一个临时输出路径。
- 只要某一步选择 BMF 后端，运行前就会检查其可用性（工具缺失时为 `BMF_NOT_AVAILABLE`），随后依次发出 `queued` 和 `running` 状态，再顺序执行计划。
- 每一步从注入的工厂获取 `ITranscoder`，把节点类型映射为 `ConversionOptions`（`step-executors.ts`），并通过 `aggregateProgress` 汇总进度，使运行级百分比等于已完成步骤加上当前步骤的百分比。
- `conflictPolicy` 设置（`overwrite`、`unique-suffix` 或 `prompt`）决定解析出的输出路径已存在时的行为。
- `workflow-cancel` 调用当前步骤的取消回调，并把当前及其余所有节点标记为 `cancelled`；应用的关闭处理器会调用 `cancelAllWorkflowRuns()`，避免 transcoder 变成孤儿。
- 每次运行都会获得一个有上限的临时目录（`app-data/workflows/tmp` 或系统临时区域）；除非设置 `keepIntermediateFiles`，中间文件会在 `finally` 中删除。
- `forwardWorkflowEvents` 把事件总线镜像到三个 `workflow-*` push 通道。renderer 会为尚未注册的运行缓冲事件，并在 `startRun` 创建本地运行记录后清空缓冲。
- 运行结束会以 `workflow` 族写入操作历史。

## 日志与可观测性

可观测性只存在于一处：`src/main/analytics/`。

- `posthogMainProvider.ts` 是唯一构造 PostHog 客户端的模块。除使用事件外，它还负责异常捕获、AI Observability，以及通过 OpenTelemetry 向 `<POSTHOG_HOST>/i/v1/logs` 导出 OTLP 日志。
- `providerFactory.ts` 选择 provider，`consent.ts` 持久化唯一的同意文件 `userData/analytics-consent.json`，`ipcBridge.ts` 向 renderer 暴露分析接口，`flags.ts` 保存两个特性开关（`workflows_page`、`analytics_group_gate`），`groups.ts` 与 `groupGate.ts` 处理分析分组，`hardware.ts` / `buildInfo.ts` 提供粗粒度、不含个人信息的属性。
- `src/renderer/analytics/posthogRendererProvider.ts` 只通过 IPC 转发 —— renderer 永远看不到项目 token。
- 原先的 `src/main/monitoring/`、`src/renderer/monitoring/` 和 `src/shared/monitoring/` 目录树、`MONITORING_*` IPC 通道以及 `userData/monitoring-consent.json` 文件都不存在了；`src/` 中已没有任何 Sentry 或 Aptabase 代码。

日志与统计相互独立，并且只保存在本地：

- `src/main/logs/log-hub.ts` 维护一个有上限的内存环形缓冲区（2000 条），条目形如 `{ timestamp, level, text, source, seq }`，两个进程都向其中写入并从中读取。
- `src/main/logs/logs-window.ts` 管理独立的 Logs 窗口；`src/main/ipc/logs.ts` 提供处理器；`src/renderer/logs/detached.ts` 在 renderer 侧镜像该中心。
- 不会向磁盘写入任何内容 —— 日志只存在于内存中，Logs 页面可把可见条目导出为 `.txt` 文件。

## 共享代码层

最重要的架构决策是所有跨进程契约都位于 `src/shared/`：

- **`types.ts`** — `ConversionOptions`、`MediaInfo`、`MediaStreamInfo`、`QueueJob`、`ConversionProgress`、`PlayerFrame`、`PlayerAudioChunk`、`WaveformData`、`ThumbnailStrip`、`EncoderCapabilities`、`LogEntry`、`FileItem`、`ConversionOperation`、`UpdateInfo`、`UpdateAsset`、`UpdateProgress`、`PendingInstall`、`AuditEntry`。
- **`workflows/`** — 版本化的定义/计划/事件类型、zod schema 与有界 JSON 防护、按节点类型划分的能力、引用解析、校验器、编译器、默认值，以及编辑器与主进程 runner 共享的 renderer 桥接类型。
- **`analytics/`** — 与厂商无关的分析门面（`AnalyticsService`、类型化事件、脱敏），以及共享的特性开关键名（`workflows_page`、`analytics_group_gate`）。
- **`ipc-channels.ts`** — `IPC` 常量对象，是所有通道字符串的唯一事实来源（135 个通道）。main、preload 和 renderer 都从中导入，因此通道名称绝不会在进程间漂移。
- **`errors.ts`** — 类型化错误系统（参见[错误处理](/zh/docs/architecture-renderer#error-handling)）。
- **`constants.ts` / `app-constants.ts`** — 数值上限和 UI 布局值（窗口尺寸、波形 bucket、缩略图尺寸、错误历史上限等）。
- **`transcoder-constants.ts` / `hwaccel-settings.ts`** — FFmpeg flag、默认值、进度模式和硬件加速设置。
- **`media-options.ts` / `codec-containers.ts` / `codec-classification.ts`** — 经过整理的 51 种视频编解码器、27 种音频编解码器、56 种像素格式列表、容器兼容性规则和编解码器族辅助函数。
- **`validation.ts`** — 用于时间/比例/比特率/范围验证的纯函数，renderer 表单和 CLI 都会用到。
- **`logger.ts` / `log-constants.ts`** — 带时间戳的 logger 加上 599 个共享日志消息模板，确保日志在各进程间保持一致。
