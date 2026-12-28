# 下载 EncodeX — 免费且开源

EncodeX **免费且开源**，支持 Windows、Mac 和 Linux。一款开源 FFmpeg 图形界面——无需账号、无水印、无文件大小限制——一切都在本地完成。

::: tip 第一次来？接下来会发生什么
安装应用，把一个视频或图片拖进窗口，选择一个配置（如 MP4 或“更小文件”），然后点击 **转换**——就完成了。所有操作都在你的电脑上本地完成。

- **第一次使用 EncodeX？** 查看[可以做什么的示例](/zh/use-cases)，或[浏览所有工具](/zh/features)。
- **卡住了？** 大多数转换只需要拖入一个文件 + 点击一个配置。仪表盘上的“快速上手”卡片会引导你选择目标。
:::

## <OsIcon name="windows" /> Windows

### 从 Microsoft Store 安装

EncodeX 已在 **[Microsoft Store](https://apps.microsoft.com/detail/9NWL11S50L1F)** 上架，支持 Windows 10 和 11。通过商店安装的版本由 Microsoft 签名和分发，更新会自动通过商店送达。下方的 SmartScreen 提示仅适用于直接下载。

<div class="download-store-badge-row">
  <MicrosoftStoreBadge />
</div>

需要最新版本、便携安装或 **Windows ARM64**？请使用直接下载。 也可从 [SourceForge](https://sourceforge.net/projects/encodex-media-converter/) 镜像下载。

### 直接下载

**Windows 10/11 · 64 位**——适合绝大多数人。

<LatestDownloads platform="windows" />

**不确定？下载 x64 版本——推荐用于大多数 Windows 电脑。**

**安装：** 打开下载好的文件，按屏幕提示操作。

::: warning 在 Windows 上首次运行 — 多点一次
EncodeX 发布版本未进行代码签名，因此 Windows SmartScreen 可能会显示「Windows protected your PC」警告和「未知发布者」信息。这是预期现象，并不表示下载已损坏。要继续：

1. 在警告中点击**更多信息**
2. 点击**仍要运行**

你只需要做这一次 —— 之后安装会正常进行。
:::

不知道选哪个？选推荐版——如果不匹配，Windows 会提示你。

### 其他平台

[macOS](#mac) · [Linux](#linux) · [Windows ARM64](#windows) · [Windows 64 位](#windows)

## <OsIcon name="apple" /> Mac

<LatestDownloads platform="macos" />

**安装：** 打开下载的 `.dmg` 文件，把 EncodeX 拖进"应用程序"文件夹。

**不确定自己的 Mac 是哪种？** 点击屏幕左上角的苹果图标（<OsIcon name="apple" label="苹果标志" />），选择"关于本机"，查看"芯片"一行。如果显示"Apple M1"（或 M2/M3/M4），选 Apple Silicon；如果显示"Intel"，选 Intel 版。

::: warning Mac 上首次启动——多一步操作
由于 EncodeX 免费且开源（不在 Mac App Store 上架），macOS 首次打开时可能提示应用"无法打开"。这很正常，这样解决：

1. 在"应用程序"文件夹里找到 EncodeX
2. 按住 **Control** 键点击该应用，选择**打开**
3. 在弹出的窗口中再点一次**打开**

只需做一次——之后就能正常打开了。
:::

## <OsIcon name="linux" /> Linux

<LatestDownloads platform="linux" />

**运行：** AppImage 是单个文件——无需安装。加上可执行权限后双击即可：

```bash
chmod +x EncodeX-*.AppImage
./EncodeX-*.AppImage
```

（许多桌面环境也可以不碰终端：右键文件 → 属性 → 允许执行，然后双击。）

## 对电脑的要求

没什么特别要求——只要电脑是近几年买的就没问题：

- **操作系统：** Windows 10+、macOS 11+ 或较新的 Linux
- **磁盘空间：** 足够容纳应用和您转换出来的文件
- **内存：** 正常配置即可

> **为什么 EncodeX 体积这么大？**
> EncodeX 内置 FFmpeg 引擎和全部受支持的组件，因此你无需单独安装 FFmpeg、编解码器或任何其他内容——以后也不用额外下载。没有任何文件被上传，也没有云端运行：[所有转换都在你的电脑上本地进行](/zh/features)。

## 文件保存位置

EncodeX 会为转换和提取的文件建议一个共享输出文件夹：Windows 上为 `C:\Users\<username>\Videos\EncodeX\`，Linux 上为 `/home/<username>/Videos/EncodeX/`，macOS 上为 `/Users/<username>/Movies/EncodeX/`。可在**设置 → 通用 → 输出文件夹**中更改，也可为单个任务或批次选择其他位置。保存设置或首次运行需要该文件夹的任务时，EncodeX 会创建它。

## 保持更新

更新方式取决于你如何安装 EncodeX：

- **Microsoft Store：** 更新由 Microsoft Store 提供并安装。
- **直接下载：** 有新版本时，EncodeX 会在应用内提醒你，并可以下载并启动更新。这些更新不会自动安装。

无论哪种方式，都不用再回到这个页面。

## 历史版本

需要旧版本？在下方展开对应版本即可下载——每个文件都标有大小和 SHA-256 校验值。

<LatestDownloads older />

## 需要帮助？

遇到问题或有疑问，发邮件到 **[developer@encodex.in](mailto:developer@encodex.in)** ——会有真人回复你。

## 隐私

我们理解信任的重要性。每次转换都在你的电脑上进行——你的文件绝不会被上传、追踪或存储在服务器上。阅读[完整隐私政策](/zh/privacy)。

## 安全

每个版本都附带[可验证的 SHA-256 校验和](/zh/security)——通过 GitHub 分发的发布版本未经代码签名或公证；Microsoft Store 版本由 Microsoft 签名和分发，如果发现问题，也可以私下报告。详见[安全页面](/zh/security)。

## 开发者：自行构建

想从源码构建？克隆仓库并运行：

```bash
git clone https://github.com/Sandeepv68/EncodeX.git
cd EncodeX
npm install
npm run dist
```

安装包会生成在 `release/` 目录中。
