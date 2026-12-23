# 功能

<!-- drift: video-codecs=51 audio-codecs=27 pixel-formats=56 builtin-profiles=115 profile-categories=8 shortcuts=71 shortcut-sections=11 locales=56 locale-subtags=36 error-codes=29 copilot-operations=13 video-filter-presets=8 mcp-tools=36 mcp-registrations=37 mcp-gui-tools=6 -->

EncodeX 是一款跨平台多媒体转换工具，将 FFmpeg 的强大能力带入现代、直观的桌面界面。基于 Electron、React 和 TypeScript 构建，它让您可以在不同格式之间转换媒体、提取音频、剪切视频和压缩图像 — 全部通过简洁、灵敏的 UI 完成，并配备批处理队列、可视化工作流编辑器、硬件加速、CLI 模式和完整的国际化。

## 1.0.0-beta.13 新功能

- **工作流（Workflows）** — Automations 功能改名并重建为可视化管道编辑器：带八种节点类型的节点画布、与各独立页面一致的节点属性表单、带逐节点进度的运行控制台，以及支持导入/导出的已保存定义库。
- **随处可用的工作流** — Remux、Demux、剪切、转码和音频提取现在也以工作流节点的形式存在，并携带与各自页面相同的默认值和辅助项。
- **仅 PostHog 的可观测性** — Sentry 和 Aptabase 后端已移除。异常捕获、功能开关、AI Observability 和应用日志全部经由 PostHog，日志页面还新增了搜索、审计面板和 OpenTelemetry 导出。
- **仪表板焕新** — 仪表板新增信用卡风格的 *getting started* 气泡和轮换的欢迎语。
- **快捷键帮助优化** — 应用内快捷键对话框现在为每个分区显示一个图标。

## 1.0.0-beta.12 新功能

- **全局输出文件夹** — 在“设置 → 常规”中为所有操作选择共用的默认文件夹。Windows 和 Linux 上初始为 `Videos\EncodeX`，macOS 上为 `Movies/EncodeX`；保存设置或首次需要该文件夹时会自动创建。每项操作仍可单独覆盖此文件夹。
- **一致的输出建议** — 转换、音频提取、图像压缩、视频剪切、Remux、Demux、批处理队列和 MCP 操作都会自动填入输出路径。

## 1.0.0-beta.10 新功能

- **更新程序修复** — 现在会在下载前创建更新缓存目录，因此 Windows 上的更新不会再因 `ENOENT` 而失败。

## 1.0.0-beta.9 新功能

- **PostHog 上线** — 注重隐私的产品事件、页面浏览、异常和日志现在通过受同意控制的分析管线处理。
- **仅限生产环境的门户** — 仪表盘、洞察、群组、回放、调查定向和日志告警均筛选为生产环境，并排除测试账户。

## 1.0.0-beta.8 新功能

- **更新程序修复** — 检测到的可用更新现在会转发给渲染进程，**检查更新**不再停留在“正在检查更新”。

## 1.0.0-beta.7 新功能

- **对话框优化** — 关闭按钮现在位于标题栏末尾，标题栏和底部栏的分隔线使用更浅的、随主题变化的颜色。

## 1.0.0-beta.6 新功能

- **Copilot 焕新** — 重新设计的对话界面、保存的聊天记录、本地 Ollama 提供程序、模型发现与重试处理，以及转录、摘要、章节、翻译和查找相似内容操作。
- **MCP 2.x Apps** — 可在 EncodeX 和第三方宿主中渲染的 React MCP App 视图、嵌入式 Copilot 仪表盘、独立的 loopback HTTP 传输，以及宿主验证流程。
- **Remux、Demux 与视频滤镜** — 覆盖应用、CLI 和 MCP 各个界面的专用无损工作流与精选滤镜链。
- **队列与通知** — 专用的 mux 队列、按标签页压缩、表格式任务详情、可分离的日志页面，以及针对后台任务结果的可选桌面通知。
- **安全与文档** — 固定版本的 Actions、强制性的审计/IPC/模糊测试关卡，以及文档、Wiki 和网站的同步更新，并配有规范 URL。

## 功能概览

### 媒体转换

在视频/音频格式之间转换，可精细控制编解码器选择（51 种视频编解码器，涵盖软件与硬件编码器家族；27 种音频编解码器）、比特率、输出分辨率（可选保持宽高比）、像素格式（56 种格式按位深分组）、质量等级（qscale）、音轨包含与否、transcoder 核心选择以及视频滤镜（8 个精选预设：crop、framerate、deinterlace、denoise、sharpen、color、grayscale、blur）。多个文件可通过批处理队列排队处理（见下文）。

### 媒体旋转与镜像

将视频和图片顺时针旋转 90°、180° 或 270°，并支持水平或垂直镜像——在转换页面和批量队列中均可完成（转码与图片压缩面板，以及单个任务的选项对话框）。旋转使用 FFmpeg 的 `transpose` 滤镜（`transpose=1` / `transpose=2,transpose=2` / `transpose=2`），与 `hflip`/`vflip` 一起合并到 `scale` 旁的单个 `-vf` 滤镜链中；镜像始终需要重新编码。在流复制模式下，旋转仅对 MP4/MOV/MKV 输出以无损的 `-metadata:s:v rotate=N` 保存；其他容器和图片输出始终走像素（重新编码）路径。

### 转换配置文件

应用预配置的编码预设以立即填充转换设置。配置文件封装了完整的编码配置——容器格式、视频编解码器、音频编解码器、比特率、CRF/质量、缩放、像素格式和高级 FFmpeg 参数——这样你就不必手动配置每一项设置。

- **8 个类别中的 115 内置配置文件**：Web 与社交（YouTube、Instagram、TikTok、Facebook、X）、设备（Apple、Android、游戏主机）、视频、专业（ProRes、DNxHD/HR、FFV1）、流媒体（HLS、DASH）、音频、图片和高级
- **自定义配置文件**——创建、编辑和删除你自己的配置文件；保存在本地存储中
- **最近使用**——快速访问最近应用的 5 个配置文件
- **类别筛选**——通过带图标徽章的类别浏览配置文件
- **批量支持**——将配置文件应用于单个批处理任务或整个队列

配置文件在转换页面和批处理队列中均可用。选择配置文件会自动填充所有相关的编码字段，同时仍允许手动覆盖。

### 无损复制

无需重新编码即可流复制视频或音轨（`-c copy`）。适用于快速更改容器格式、remux 或对画质保持要求极高的场景。

### Remux 与 Demux

- **Remux** — 在流复制的同时更改容器，可选流映射、添加外部字幕/音频、封面、章节导入或删除、字幕编解码器选择以及音频同步偏移。
- **Demux** — 将每个视频/音频/字幕流提取为独立文件，可选按类型转换（视频容器、音频编解码器、字幕格式），并可对重新编码的视频应用视频滤镜。

这两个页面以及**音频提取**在选定输入后都会打开并排的 `MediaPlayer` 预览面板。面板带拖拽和缩放手柄、关闭/显示开关以及标题栏布局重置。

### Copilot（AI 助手）

Copilot 页面根据自然语言目标针对文件和文件夹规划工作。支持 13 种操作：六种由队列支持（`convert`、`remux`、`demux`、`extract_audio`、`compress_image`、`cut`），以及七种只读媒体智能操作（`analyze`、`transcribe`、`summarize`、`chapters`、`search_transcript`、`translate`、`find_similar`）。计划可由确定性的离线 `rules` 引擎（默认）生成，也可由 OpenAI、Anthropic、Gemini 或本地运行时生成。提交计划会复用批处理队列。API 密钥会发送到主进程，加密后存储，且永远不会返回给 renderer；设置中只显示密钥是否存在以及脱敏提示。

### 硬件加速

硬件加速编码，自动检测可用的编码器家族。支持 NVIDIA NVENC、Intel QSV、AMD AMF、VAAPI、Apple VideoToolbox 和 Microsoft Media Foundation 编码器。加速可以开关，并提供模式选择 — `auto` 为所选硬件编码器家族添加匹配的 FFmpeg `-hwaccel` flag，`encode` 依赖编码器自身的加速能力 — 还有编码器类型过滤（`auto` / `hardware` / `software`），将视频编解码器选择器缩小为全部、仅 GPU 或仅 CPU 编码器。可用编码器在运行时从内置的 FFmpeg 二进制探测，编解码器选择器会根据二进制实际提供的内容进行过滤。

### 媒体信息

探测媒体文件并查看详细的每流信息：编解码器、profile、level、分辨率、显示宽高比、像素格式、位深、色彩范围/空间/传递函数/原色、帧率、比特率、采样率、采样格式、声道数/布局、时长、起始时间、帧数、语言和标签。适用于视频、音频和字幕流。

### 图像压缩

使用 FFmpeg 的图像编解码器压缩图像（JPEG、PNG、WebP、BMP、GIF、TIFF、PPM、PGM、PBM），可配置质量等级和分辨率缩放。包括实时预览、文件大小读数，以及针对 JPEG/PNG/WebP 输入的完整 EXIF 元数据面板（含 RGB 和 luma 直方图）。

### 音频提取

从视频文件中提取音轨。输出为 AAC、MP3、AC3、FLAC、WAV、Vorbis、Opus、ALAC 或 27 种受支持的音频编解码器中的任意一种。当存在多条音轨时可以选择源音频流。

### 视频剪切

预览并剪切视频片段，支持帧精确的开始/结束时间或时长选择。内置播放器同步解码视频帧（通过 FFmpeg rawvideo 管道送入 HTML Canvas 元素）和音频（通过单独的 S16LE PCM 管道转换为浮点并送入 Web Audio API），并配有可缩放的多轨时间线：视频缩略图拼图、音频波形、保留/变暗区域遮罩、拖拽修剪手柄和可拖动的播放头。

### 批处理队列

以可配置的操作（转码、提取音频、压缩图像、remux、demux）处理多个文件。任务通过一个审阅对话框添加，在进入队列之前可调整输出名称和选项。

- **并行处理** — 最多同时运行 4 个任务（`MAX_QUEUE_CONCURRENCY = 4`）；并发上限默认为 1，可在运行时配置并持久化。
- **队列生命周期** — 启动、暂停和恢复整个队列；全部取消；清除已完成/失败的任务；移除单个任务。
- **重新排序** — 拖放重排队列中的任务（带放置区域），底层由 `QUEUE_MOVE_TO` 通道支持，报告任务的新位置。
- **任务编辑** — 在任何排队任务开始前替换其选项（及可选的输出路径）（`QUEUE_UPDATE_OPTIONS`）。
- **导出 / 导入** — 将队列保存到 JSON 文件并在之后重新导入（`QUEUE_EXPORT` / `QUEUE_IMPORT`），使用专用的 `INVALID_QUEUE_FILE` 错误码进行校验。
- **持久化** — 队列快照（任务 + 并发数）持久保存到用户数据目录的 `queue-state.json` 中，并在启动时恢复。
- **状态过滤器** — 按 queued / running / done / failed 过滤任务列表，另有可聚焦的搜索框。
- **完成后电源操作** — 可选在队列清空后关机、睡眠或休眠机器（按平台使用 `shutdown`、`pmset` 或 `systemctl`；Windows 支持强制关闭标志）。
- **实时反馈** — 通过 IPC 流式传输每个任务的实时进度（百分比、时间、速度、ETA），每任务的错误处理，以及导航计数徽章显示待完成工作。

### 工作流（Workflows）

**Workflows** 页面（`/workflows`）是一个可视化管道编辑器。在画布上搭建媒体操作图，并将其作为单个任务运行，附逐节点进度。它取代了原有的 *Automations* 功能，旧的 *stage* 概念也已不复存在 —— 工作流现在就是节点与边的普通图。

- **三栏编辑器** — 节点库（可折叠，支持垂直或水平布局）、React Flow 画布（缩略图、缩放控件、拖拽连线、逐节点运行状态环），以及带 **Console** 和 **Inspector** 标签的详情面板。此外还有已保存定义的库抽屉和工具栏（新建、库、保存、另存为、复制、删除、导入、导出、选择输入、设置、运行、取消）。
- **八种节点类型** — `input`、`transcode`、`extractAudio`、`cut`、`remux`、`demux`、`compressImage`、`output`。
- **逐节点属性表单** — 每个操作节点都提供与其独立页面（转换、音频提取、视频剪切、Remux、Demux、图像压缩）一致的控件，转码节点还可选择转换配置文件，remux/demux 节点带源流选择器（复选框表格，回退为原始 `-map` 字段）。
- **校验** — 14 种问题代码覆盖空图、缺少输入/输出、重复 id、环路、孤立节点、媒体类型不匹配、后端不可用、无效引用和缺失选项。
- **执行** — 步骤按顺序执行，每一步读取上一步的输出；冲突策略（覆盖 / 唯一后缀 / 提示）、临时目录模式（应用数据 / 系统临时）、保留中间文件和取消均可配置，终止的运行会以 `workflow` 家族记录到历史中。
- **已保存定义** — 定义保存在 `workflows/definitions.json`（并带有一个 `.bak` 副本），可复制、删除、导入并导出为可移植 JSON。每份数据都受上限约束：100 个工作流、200 个节点、500 条边、每个文件 4 MiB。
- **由功能开关控制** — 页面受 PostHog 的 `workflows_page` 开关控制；路由、导航项和仪表板卡片都遵循该开关。

### 多 Transcoder 核心

- **FFmpeg API** — fluent-ffmpeg Node.js 绑定，提供程序化进度事件
- **FFmpeg CLI** — 通过子进程直接调用 CLI，无需原生绑定
- **BMF 框架** — 用于高级管道场景的 BMF CLI 工具（需要单独安装）

### 设置

专用设置页面，用于主题、硬件加速（启用/禁用、模式、编码器类型）、窗口置顶、开机自启、批处理队列并发数、完成后电源操作、MCP 服务器（启用/禁用、端口、访问令牌）、AI 提供方/模型/密钥编辑器，以及遥测退出选项（错误报告 + 用量分析，默认开启）。普通偏好设置持久化到 `localStorage` 并同步到主进程；MCP 设置持久化到 `mcp-settings.json`，AI 密钥由主进程加密。

### MCP Server {#mcp-server}

EncodeX 可以作为 [Model Context Protocol](https://modelcontextprotocol.io) 服务器运行，使 AI 助手和自动化客户端能够直接操作它。提供两种接入方式：

- **独立 stdio 服务器** — 通过 `encodex --mcp`（或 `node dist/mcp/index.js`）启动，在 stdio 上使用 JSON-RPC 通信，stdout 保留用于协议消息。这是 MCP 宿主启动服务器进程时使用的模式。
- **内嵌 HTTP 服务器** — 一个可选的 Streamable HTTP 端点，位于 `http://127.0.0.1:8765/mcp`，在 GUI 运行期间通过**设置 → MCP 服务器**启用。它与同一个工具核心以及正在运行的应用的任务队列共享状态。

stdio 接口暴露 36 个模型可见工具（37 个注册项，包含仅应用内使用的 `commit_operation`）；内嵌 HTTP 接口额外提供 6 个 GUI 对等工具（`get_queue_state`、`cancel_all_jobs`、`get_timeline`、`extract_preview`、`get_system_info`、`check_for_updates`），共计 42 个模型可见工具（43 个注册项）。两种接口都暴露 3 个资源（`encodex://profiles`、`encodex://capabilities`、`encodex://codecs`）和 4 个提示模板（`convert-video`、`extract-audio`、`compress-image`、`batch-convert`）。转换是异步的：先启动任务，然后轮询 `get_job` 或 `list_jobs` 获取进度和结果。

内嵌服务器仅绑定回环地址，校验 `Origin` 头，支持可选的 Bearer 令牌（以恒定时间比较），并且在 `/mcp` 上仅接受 `GET`、`POST` 和 `DELETE`。服务器停止或应用退出时，所有会话都会被强制关闭。MCP 设置（启用状态、端口、令牌）持久化在用户数据目录下的 `mcp-settings.json` 中。

### 键盘快捷键

中央快捷键注册表（`src/renderer/constants/shortcuts.ts`）定义了 11 个分区（global、convert、media info、image compress、audio extract、video cut、remux、demux、batch queue、logs、dashboard）共 71 个快捷键。亮点：

- `Ctrl+/` — 打开快捷键帮助对话框
- `Alt+0`…`Alt+9` — 直接跳转到某个页面（`Alt+0` 为 Remux）
- `Ctrl+O` / `Ctrl+Shift+S` / `Ctrl+Enter` — 选择输入 / 选择输出 / 开始任务（各页面保持一致）
- `Ctrl+Shift+P` / `Ctrl+Shift+C` — 暂停 / 取消当前任务
- 批处理队列：`Ctrl+E` 导出、`Ctrl+I` 导入、`1`–`5` 状态过滤、`F` 聚焦搜索
- 日志：`Ctrl+L` 清空、`Ctrl+Shift+D` 下载
- 视频剪切播放器：`空格` 播放/暂停、`M` 静音、方向键定位

组合键通过 `event.code` 匹配，因此不受键盘布局影响。工具提示的文字也来自同一注册表，应用内帮助对话框按分区分组显示快捷键，并为每个分区配一个图标。

### 活动指示灯与任务弹出框

当转换、音频提取或视频剪切运行时，相应导航行上会出现闪烁指示灯；Batch Queue 行实时显示未完成任务数量。悬停（或键盘聚焦）指示灯会打开锚定于其上的弹出框，显示任务标题、本地化状态（含暂停状态和并行并发徽章）、源文件缩略图、文件名和实时进度条 — 批量推进时还会堆叠展示等待任务的缩略图。弹出框使用柔和阴影，箭头指向指示灯。

### 关闭确认

当有任务运行时关闭窗口会经过确认流程：主进程询问 renderer（`WINDOW_CLOSE_REQUESTED`），后者显示列出活跃工作的对话框，确认后才会关闭（`WINDOW_CONFIRM_CLOSE`）。启动时主窗口加载期间会显示 splash 画面。

### 仪表板

落地页为每个工具提供快速操作磁贴（数字键 `1`–`8` 直接跳转），并有季节性彩蛋品牌标识（见下文）。仪表板还带有信用卡风格的 *getting started* 气泡 —— 扁平气泡背景配三个醒目的强调色大圆 —— 引导新用户熟悉核心工具；此外还有轮换的欢迎语，会依次切换五个随机 locale 并带淡入淡出过渡，最终停留在用户所用语言上（每次应用运行播放一次）。

### 彩蛋

在节日日期，仪表板会将默认应用 logo 换成节日主题图案 — 圣诞节、万圣节、新年、7 月 4 日、复活节、排灯节和洒红节。每个节日在其日期前后 7 天内生效；排灯节和洒红节遵循印度阴阳历的精选日期（2026–2035），其他年份采用天文回退计算。

### 日志

**日志**页面（`/logs`）通过 IPC 聚合主进程和 renderer 进程的控制台输出。支持级别过滤（DEBUG/INFO/WARN/ERROR）、全文搜索、清空，以及将过滤后的条目导出为 `.txt` 文件。该页面可分离到独立窗口，在主窗口繁忙时仍持续接收流，并同时显示最近的审计条目。快捷键：`Ctrl+L` 清空、`Ctrl+Shift+D` 下载过滤后的日志、`F` 聚焦搜索框。

条目为 `{ timestamp, level, text, source, seq }`，保存在内存中的环形缓冲里（最近 2000 条）—— 除非用户导出，否则不会写入磁盘。相关实现位于 `src/main/logs/log-hub.ts`、`src/main/logs/logs-window.ts` 和 `src/renderer/logs/detached.ts`。

### 错误监控

基于 PostHog 的错误捕获，可在设置中由用户控制授权同意。未捕获的异常和未处理的 Promise 拒绝在两个进程中都会被捕获，renderer 错误通过 `analytics-capture-exception` 通道转发，`Logger.error()` 的输出也汇入同一数据流。

PostHog 是唯一的后端：Sentry 和 Aptabase 后端已移除，连带 `MONITORING_*` IPC 通道、`userData/monitoring-consent.json` 文件以及 `SENTRY_*` / `APTABASE_*` 环境变量也已不复存在。异常上报（`captureException`）、AI Observability、功能开关以及 OpenTelemetry OTLP 日志导出全部经由 PostHog。

### 用量分析

与提供方无关、仅含分类信息（categorical-only）的用量分析（PostHog），由设置中与错误捕获相同的授权开关驱动。共 138 个事件、15 个分组；事件绝不包含媒体内容、文件名、路径或大小。按组别的发射开关（`ANALYTICS_GROUPS`）和远程的 `analytics_group_gate` 开关可以在不发布新版本的情况下静音嘈杂的分组。除非显式设置 `POSTHOG_AI_CAPTURE_CONTENT=true`，AI Observability 仅包含元数据。总共存在两个功能开关：`workflows_page` 和 `analytics_group_gate`。

### 通知

Toast 通知（success/info/warning/error），持续时间可配置，提供非阻塞反馈，叠加在全局错误 snackbar 之上。

### 自定义窗口边框

无边框应用窗口，配自定义标题栏，提供最小化 / 切换最大化 / 关闭控件、可拖动区域和窗口置顶支持。主窗口加载期间显示非交互式 splash 画面。

### 深色 / 浅色主题

跟随系统的主题检测与手动切换。主题偏好持久化到 `localStorage`（`encodex-theme` 键）。

### RTL 支持

为阿拉伯语和希伯来语 locale（`ar-SA`、`ar-AE`、`ar-JO`、`he-IL`）提供从右到左布局支持。通过 Emotion RTL 样式插件，切换语言时方向自动切换。

### 国际化

56 个 locale：

| 语言        | Locales                                    |
| ----------- | ------------------------------------------ |
| 英语        | `en-US`, `en-GB`, `en-IN`, `en-CA`, `en-AU`, `en-SG`, `en-ZA`, `en-NZ`, `en-IE` |
| 西班牙语    | `es-ES`, `es-MX`, `es-AR`, `es-CL`         |
| 法语        | `fr-FR`, `fr-CA`, `fr-BE`                  |
| 印地语      | `hi-IN`                                    |
| 德语        | `de-DE`, `de-BE`                           |
| 意大利语    | `it-IT`                                    |
| 荷兰语      | `nl-NL`, `nl-BE`                           |
| 瑞典语      | `sv-SE`                                    |
| 挪威语      | `nb-NO`                                    |
| 葡萄牙语    | `pt-BR`, `pt-PT`                           |
| 乌克兰语    | `uk-UA`                                    |
| 俄语        | `ru-RU`                                    |
| 波兰语      | `pl-PL`                                    |
| 泰语        | `th-TH`                                    |
| 僧伽罗语    | `si-LK`                                    |
| 蒙古语      | `mn-MN`                                    |
| 马来语      | `ms-MY`, `ms-SG`                           |
| 中文        | `zh-SG`, `zh-TW`                           |
| 日语        | `ja-JP`                                    |
| 韩语        | `ko-KR`                                    |
| 印尼语      | `id-ID`                                    |
| 菲律宾语    | `fil-PH`, `tl-PH`                          |
| 南非荷兰语  | `af-ZA`                                    |
| 希伯来语    | `he-IL`                                    |
| 阿拉伯语    | `ar-SA`, `ar-AE`, `ar-JO`                  |
| 尼泊尔语    | `ne-NP`                                    |
| 高棉语      | `km-KH`                                    |
| 越南语      | `vi-VN`                                    |
| 老挝语      | `lo-LA`                                    |
| 毛利语      | `mi-NZ`                                    |
| 冰岛语      | `is-IS`                                    |
| 格陵兰语    | `kl-GL`                                    |
| 爱尔兰语    | `ga-IE`                                    |
| 芬兰语      | `fi-FI`                                    |
| 丹麦语      | `da-DK`                                    |

### 应用内更新

自定义更新管理器，检查 GitHub Releases 获取新版本，通知用户可用性，在应用内下载平台对应的安装程序（`.exe` / `.dmg` / `.AppImage`）并实时报告进度；用户可选择立即安装，或安排在下次重启时安装。版本比较遵循 semver 优先级规则（包括预发布标识符），忽略构建元数据。当 GitHub 发布 `sha256` 或 `sha512` 资产摘要时，下载内容会据此校验。更新不会自动安装。更新流程完全集成到 About 页面，配有"检查更新"按钮和全局对话框。

### 错误处理

结构化错误系统，带有 29 个类型化错误码（`ErrorCode`）、面向用户的本地化消息、全局错误 snackbar、内联错误横幅、toast 通知、嵌套 React error boundaries 和应用内错误历史（上限 50）。所有错误都通过 `formatError()` 规范化并通过 IPC 传播。

### MCP Apps 与本地模型

- **MCP 服务器**：EncodeX 提供 Model Context Protocol 服务器（通过 `encodex --mcp` 使用 stdio，或以嵌入式 Streamable HTTP 服务器运行在 `127.0.0.1:8765/mcp`）。stdio 接口公开 36 个对模型可见的工具（37 个注册项，包含仅应用内可用的 `commit_operation`）；嵌入式接口额外提供 6 个 GUI 对等工具（共 43 个注册项、42 个对模型可见）。此外还有三个资源（`encodex://profiles`、`encodex://capabilities`、`encodex://codecs`）和四个提示模板。
- **交互视图（MCP Apps）**：提供 11 个独立的 `ui://` 视图（队列、任务、媒体信息、转换、确认、检查器、计划、实验室、错误、批量、工作流）。会修改状态的工具会先返回提案，只有用户批准后才真正执行。
- **本地模型运行时**：本地提供方（`src/mcp/local-model-client.ts`，`ENCODEX_LOCAL_MODEL_URL`、`ENCODEX_LOCAL_MODEL_MODEL`）、语音转文字（`src/mcp/stt-engine.ts`，`ENCODEX_WHISPER_BIN`、`ENCODEX_WHISPER_MODEL`）和翻译（`src/mcp/translate-engine.ts`）均在本机运行；未配置引擎时会抛出类型化错误（`TRANSCRIPTION_UNAVAILABLE`、`TRANSLATION_UNAVAILABLE`）。
- **输出体积估算**：`src/shared/estimate.ts` 在转换前估算输出大小 —— 这是实验性的粗略上界，任何位置都会标注为估算值。
- **审计日志**：所有会修改状态的操作（转换、队列编辑、计划提交）通过 `src/shared/audit.ts` 和 `audit-entry` IPC 通道写入结构化记录。


## 支持的媒体格式

### 视频编解码器（51）

| 分组                       | 编解码器                                                                                                                                                                                                                                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **软件（28）**             | H.264 (libx264, libx264rgb), H.265/HEVC (libx265, Kvazaar), VP8 (libvpx), VP9 (libvpx-vp9), AV1 (libaom-av1, SVT-AV1, rav1e), MPEG-4 (libxvid, mpeg4), MPEG-1, MPEG-2, Theora, JPEG 2000 (libopenjpeg), WebP (libwebp, libwebp_anim), ProRes (prores, prores_ks), Huffyuv, FFV1, Ut Video, MJPEG, PNG, TIFF, VC-2, AVS (libxavs, libxavs2) |
| **NVIDIA NVENC（3）**      | H.264 (h264_nvenc), H.265 (hevc_nvenc), AV1 (av1_nvenc)                                                                                                                                                                                                                                                                                    |
| **Intel QSV（5）**         | H.264, H.265, MPEG-2, VP9, AV1                                                                                                                                                                                                                                                                                                             |
| **AMD AMF（3）**           | H.264, H.265, AV1                                                                                                                                                                                                                                                                                                                          |
| **VAAPI（6）**             | H.264, H.265, MJPEG, VP8, VP9, AV1                                                                                                                                                                                                                                                                                                         |
| **Apple VideoToolbox（4）**| H.264, H.265, ProRes, VP9                                                                                                                                                                                                                                                                                                                  |
| **Media Foundation（2）**  | H.264, H.265                                                                                                                                                                                                                                                                                                                               |

### 音频编解码器（27）

| 分组              | 编解码器                                                  |
| ----------------- | --------------------------------------------------------- |
| **AAC/MPEG**      | AAC (native, FDK), MP3 (LAME, libshine), MP2 (libtwolame) |
| **Dolby**         | AC-3, E-AC-3, TrueHD, DTS, MLP                            |
| **无损**          | FLAC, ALAC, WavPack                                       |
| **流媒体**        | Vorbis, Opus, Speex, AMR-WB                               |
| **PCM**           | s16le, s24le, f32le, s16be, u8, A-law, Mu-law             |
| **Windows Media** | WMA v1, WMA v2                                            |
| **其他**          | ADPCM IMA (WAV)                                           |

### 像素格式（56）

| 分组                 | 格式                                                                                   |
| ------------------- | -------------------------------------------------------------------------------------- |
| **YUV 8-bit**       | yuv420p, yuv422p, yuv444p, yuv410p, yuv411p, yuv440p, yuvj420p, yuvj422p, yuvj444p     |
| **YUV 10-bit**      | yuv420p10le, yuv422p10le, yuv444p10le                                                  |
| **YUV 12-bit**      | yuv420p12le, yuv422p12le, yuv444p12le                                                  |
| **YUV 16-bit**      | yuv420p16le, yuv444p16le                                                               |
| **YUV 半平面**      | nv12, nv21, nv16, nv20le                                                               |
| **带 Alpha 的 YUV** | yuva420p, yuva422p, yuva444p, yuva420p10le, yuva444p10le, yuva444p16le                 |
| **打包 RGB**        | rgb24, bgr24, rgb0, bgr0, rgba, bgra, argb, abgr, rgb48le, bgr48le, rgba64le, bgra64le |
| **平面 RGB**        | gbrp, gbrp10le, gbrp12le, gbrp16le, gbrap, gbrap10le, gbrap16le                        |
| **单色**            | gray, gray10le, gray12le, gray16le, grayf32le, ya8, ya16le                             |
| **HDR**             | p010le, p016le, x2rgb10le                                                              |

### 输入文件扩展名

| 类别   | 扩展名                                                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 视频     | `mp4`, `m4v`, `avi`, `mkv`, `mov`, `qt`, `flv`, `f4v`, `wmv`, `asf`, `webm`, `3gp`, `3g2`, `mpg`, `mpeg`, `mts`, `m2ts`, `ts`, `mxf`, `ogv`, `ogg`, `vob`, `divx`, `dv`, `rm`, `rmvb`, `h264`, `h265`, `hevc` |
| 音频     | `mp3`, `aac`, `wav`, `flac`, `ogg`, `opus`, `m4a`, `wma`, `alac`, `aiff`, `aif`, `au`, `caf`, `pcm`, `mid`, `midi`                                                                                            |
| 图像     | `jpg`, `jpeg`, `png`, `webp`, `bmp`, `gif`, `tiff`, `tif`, `svg`, `ico`, `heic`, `heif`, `avif`, `ppm`, `pgm`, `pbm`, `xbm`                                                                                   |
| 字幕     | `srt`, `ass`, `ssa`, `vtt`, `sub`, `idx`, `smi`                                                                                                                                                               |

## 验证工具

| 函数                         | 描述                        | 接受的格式                                            |
| ---------------------------- | --------------------------- | ----------------------------------------------------- |
| `isValidTime(value)`         | 校验时间字符串              | `HH:MM:SS`、`HH:MM:SS.mmm`、秒（数字）                |
| `isValidScale(value)`        | 校验分辨率/缩放             | `WxH`、`W:H`、百分比 `1%`–`999%`、正数                 |
| `isValidBitrate(value)`      | 校验比特率字符串            | 如 `128k`、`1M`、`2000K`                              |
| `isInRange(value, min, max)` | 检查数值范围                | 任意有限数值                                          |

## Transcoder 常量

| 常量                                              | 值                                                                                                                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `TRANSCODER_TYPES`                                | `['FFMPEG', 'FFTOOL', 'BMF']`                                                                                                                                      |
| `TRANSCODER_LABELS`                               | `{ FFMPEG: 'FFmpeg (API)', FFTOOL: 'FFmpeg (CLI)', BMF: 'BMF Framework' }`                                                                                         |
| `FFMPEG_FLAGS`                                    | `-c`, `-vcodec`, `-acodec`, `-b:v`, `-b:a`, `-qscale:v`, `-vf`, `-pix_fmt`, `-color_range`, `-ss`, `-to`, `-t`, `-y`, `-i`, `-an`, `-sn`, `-dn`, `-re`, `-copyts`  |
| `FFPROBE_FLAGS`                                   | `-v quiet -print_format json -show_format -show_streams`                                                                                                           |
| `TRANSCODER_COMMANDS`                             | `bmf_ffmpeg`, `bmf_ffprobe`, `ffmpeg`, `ffprobe`                                                                                                                   |
| `TRANSCODER_DEFAULTS.PROGRESS_INTERVAL_MS`        | `500`                                                                                                                                                              |
| `TRANSCODER_DEFAULTS.PLAYER_DEFAULT_WIDTH/HEIGHT` | `640` / `360`                                                                                                                                                      |
| `TRANSCODER_DEFAULTS.PLAYER_FPS_CAP`              | `30`                                                                                                                                                               |
| `TRANSCODER_DEFAULTS.FFPROBE_TIMEOUT_MS`          | `30000`                                                                                                                                                            |
| `CONVERSION_DEFAULTS.VIDEO_CODEC`                 | `libx264`                                                                                                                                                          |
| `CONVERSION_DEFAULTS.AUDIO_CODEC`                 | `aac`                                                                                                                                                              |
| `CONVERSION_DEFAULTS.QSCALE`                      | `23`                                                                                                                                                               |
| `CONVERSION_DEFAULTS.PIXEL_FORMAT`                | `yuv420p`                                                                                                                                                          |
| `CONVERSION_DEFAULTS.SCALE`                       | `1920x1080`                                                                                                                                                        |
| `CONVERSION_DEFAULTS.VIDEO_BITRATE`               | `2000k`                                                                                                                                                            |
| `CONVERSION_DEFAULTS.AUDIO_BITRATE`               | `192k`                                                                                                                                                             |
| `QSCALE_RANGE.MIN/MAX`                            | `1` / `31`                                                                                                                                                         |
