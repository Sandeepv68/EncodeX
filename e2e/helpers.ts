import { spawnSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

/**
 * Resolves the ffmpeg executable to use for e2e media generation.
 *
 * Prefers the bundled `ffmpeg-static` binary when available and falls back to a
 * system `ffmpeg` on PATH so fixtures can still be created in dev environments.
 * @returns {string} Absolute or command name path to ffmpeg.
 */
export function getFfmpegPath(): string {
  try {
    const ffmpegStatic = require('ffmpeg-static') as string;
    if (fs.existsSync(ffmpegStatic)) return ffmpegStatic;
  } catch {}
  return 'ffmpeg';
}

/**
 * Ensures a small MP4 test media file exists in the given directory.
 *
 * Generates a 1-second H.264 video with an AAC tone when missing and returns the
 * file path, allowing e2e specs to share a deterministic input asset.
 * @param {string} outputDir - Directory where the media file should be created.
 * @param {string} [name] - Output filename.
 * @returns {string} Path to the generated or existing media file.
 */
export function generateTestMedia(outputDir: string, name = 'test-input.mp4'): string {
  const outputPath = path.join(outputDir, name);
  if (fs.existsSync(outputPath)) return outputPath;

  const ffmpeg = getFfmpegPath();
  const result = spawnSync(
    ffmpeg,
    [
      '-f',
      'lavfi',
      '-i',
      'testsrc=duration=1:size=320x240:rate=1',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440:duration=1',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-shortest',
      '-y',
      outputPath,
    ],
    { timeout: 30000 },
  );

  if (result.status !== 0) {
    throw new Error(`Failed to generate test media: ${result.stderr.toString()}`);
  }

  return outputPath;
}

/**
 * Ensures a three-stream MKV fixture exists for demux-related tests.
 *
 * Builds an MKV containing video, audio, and an SRT subtitle track so specs can
 * verify per-stream extraction and subtitle format conversion.
 * @param {string} outputDir - Directory where the media file should be created.
 * @param {string} [name] - Output filename.
 * @returns {string} Path to the generated or existing MKV fixture.
 */
export function generateTestDemuxSource(outputDir: string, name = 'demux-source.mkv'): string {
  const outputPath = path.join(outputDir, name);
  if (fs.existsSync(outputPath)) return outputPath;

  const ffmpeg = getFfmpegPath();
  const subtitlePath = generateTestSubtitle(outputDir, `${path.parse(name).name}-subs.srt`);
  const result = spawnSync(
    ffmpeg,
    [
      '-f',
      'lavfi',
      '-i',
      'testsrc=duration=1:size=320x240:rate=1',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440:duration=1',
      '-i',
      subtitlePath,
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-c:s',
      'srt',
      '-shortest',
      '-y',
      outputPath,
    ],
    { timeout: 30000 },
  );

  if (result.status !== 0) {
    throw new Error(`Failed to generate demux test source: ${result.stderr.toString()}`);
  }

  return outputPath;
}

/**
 * Ensures a tiny PNG image fixture exists for image-related tests.
 *
 * Generates a 64x64 solid-color PNG via ffmpeg when absent and returns its path.
 * @param {string} outputDir - Directory where the image should be created.
 * @param {string} [name] - Output filename.
 * @returns {string} Path to the generated or existing image file.
 */
export function generateTestImage(outputDir: string, name = 'sample.png'): string {
  const outputPath = path.join(outputDir, name);
  if (fs.existsSync(outputPath)) return outputPath;

  const ffmpeg = getFfmpegPath();
  const result = spawnSync(ffmpeg, ['-f', 'lavfi', '-i', 'color=c=red:s=64x64', '-frames:v', '1', '-y', outputPath], {
    timeout: 30000,
  });

  if (result.status !== 0) {
    throw new Error(`Failed to generate test image: ${result.stderr.toString()}`);
  }

  return outputPath;
}

/**
 * Ensures a JPEG-named image fixture exists for tests expecting a JPG asset.
 *
 * Reuses the image generator with a JPEG filename to provide a cover-style test image.
 * @param {string} outputDir - Directory where the image should be created.
 * @param {string} [name] - Output filename.
 * @returns {string} Path to the generated or existing image file.
 */
export function generateTestJpeg(outputDir: string, name = 'cover.jpg'): string {
  return generateTestImage(outputDir, name);
}

/**
 * Ensures a short AAC audio fixture exists for mux/remux tests.
 *
 * Generates a 1-second sine-wave M4A file when missing and returns its path.
 * @param {string} outputDir - Directory where the audio file should be created.
 * @param {string} [name] - Output filename.
 * @returns {string} Path to the generated or existing audio file.
 */
export function generateTestAudio(outputDir: string, name = 'extra-audio.m4a'): string {
  const outputPath = path.join(outputDir, name);
  if (fs.existsSync(outputPath)) return outputPath;

  const ffmpeg = getFfmpegPath();
  const result = spawnSync(ffmpeg, ['-f', 'lavfi', '-i', 'sine=frequency=880:duration=1', '-c:a', 'aac', '-y', outputPath], {
    timeout: 30000,
  });

  if (result.status !== 0) {
    throw new Error(`Failed to generate test audio: ${result.stderr.toString()}`);
  }

  return outputPath;
}

/**
 * Atomically writes a text fixture unless it already exists. Uses an exclusive
 * create so an absent check and a later write cannot race (CWE-367).
 */
function writeTestFileIfAbsent(outputPath: string, content: string): void {
  try {
    const fd = fs.openSync(outputPath, 'wx');
    try {
      fs.writeFileSync(fd, content, 'utf8');
    } finally {
      fs.closeSync(fd);
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
  }
}

/**
 * Ensures a minimal SRT subtitle fixture exists for subtitle-handling tests.
 *
 * Writes the file atomically when absent so parallel test setup cannot race on creation.
 * @param {string} outputDir - Directory where the subtitle file should be created.
 * @param {string} [name] - Output filename.
 * @returns {string} Path to the generated or existing subtitle file.
 */
export function generateTestSubtitle(outputDir: string, name = 'extra-subs.srt'): string {
  const outputPath = path.join(outputDir, name);
  writeTestFileIfAbsent(outputPath, '1\n00:00:00,000 --> 00:00:01,000\nEncodeX e2e subtitle\n');
  return outputPath;
}

/**
 * Ensures a minimal FFmetadata chapters fixture exists for chapter-handling tests.
 *
 * Writes a single-chapter metadata file atomically when absent and returns its path.
 * @param {string} outputDir - Directory where the chapter file should be created.
 * @param {string} [name] - Output filename.
 * @returns {string} Path to the generated or existing chapter metadata file.
 */
export function generateTestChapters(outputDir: string, name = 'extra-chapters.ffmeta'): string {
  const outputPath = path.join(outputDir, name);
  writeTestFileIfAbsent(
    outputPath,
    [';FFMETADATA1', '', '[CHAPTER]', 'TIMEBASE=1/1000', 'START=0', 'END=1000', 'title=EncodeX e2e chapter', ''].join('\n'),
  );
  return outputPath;
}

/**
 * Reads a file's leading bytes and returns them as a lowercase hex string.
 *
 * Used by e2e tests to assert container signatures such as EBML for MKV or `ftyp` for MP4.
 * @param {string} filePath - Path to the file to inspect.
 * @param {number} [byteCount] - Number of leading bytes to read.
 * @returns {string} Hex-encoded leading bytes.
 */
export function readContainerMagic(filePath: string, byteCount = 8): string {
  const buffer = Buffer.alloc(byteCount);
  const fd = fs.openSync(filePath, 'r');
  try {
    fs.readSync(fd, buffer, 0, byteCount, 0);
  } finally {
    fs.closeSync(fd);
  }
  return buffer.toString('hex');
}

/**
 * Resolves the built app artifact paths used by Electron e2e launches.
 *
 * Centralizes the expected dist locations for main, preload, and renderer outputs.
 * @returns {{ root: string; mainEntry: string; preloadEntry: string; rendererIndex: string }} Build artifact paths.
 */
export function getBuildPaths() {
  const root = path.resolve(__dirname, '..');
  return {
    root,
    mainEntry: path.join(root, 'dist', 'main', 'index.js'),
    preloadEntry: path.join(root, 'dist', 'preload', 'index.js'),
    rendererIndex: path.join(root, 'dist', 'renderer', 'index.html'),
  };
}

/**
 * Verifies that required Electron build artifacts exist before launching e2e tests.
 *
 * Throws with a clear message listing missing outputs so the caller can rebuild first.
 * @returns {void}
 */
export function ensureBuildExists(): void {
  const paths = getBuildPaths();
  const missing = [
    ['dist/main/index.js', paths.mainEntry],
    ['dist/preload/index.js', paths.preloadEntry],
    ['dist/renderer/index.html', paths.rendererIndex],
  ].filter(([, p]) => !fs.existsSync(p as string));

  if (missing.length > 0) {
    throw new Error(`Build artifacts missing. Run "npm run build" first.\nMissing: ${missing.map(([name]) => name).join(', ')}`);
  }
}
