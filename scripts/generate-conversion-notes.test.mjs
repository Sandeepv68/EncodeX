/**
 * @fileoverview Tests for the generated conversion-page technical notes.
 *
 * Run with: npm run docs:notes:test
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyBlock,
  buildBlock,
  parseCodecContainers,
  parseProfileCounts,
  renderNotes,
  targetContainer,
} from './generate-conversion-notes.mjs';

const CODEC_SOURCE = `
const CONTAINERS: Record<string, CodecContainerInfo> = {
  h264: { extension: 'mp4', containers: ['mp4', 'mkv', 'mov', 'avi', 'flv'] },
  h265: { extension: 'mp4', containers: ['mp4', 'mkv', 'mov'] },
  av1: { extension: 'webm', containers: ['webm', 'mkv', 'mp4'] },
  other: { extension: 'mkv', containers: ['mkv', 'mp4'] },
};
`;

const PROFILE_SOURCE = `
export const BUILTIN_PROFILES: ConversionProfile[] = [
  { id: 'a', container: 'mp4' },
  { id: 'b', container: 'mp4' },
  { id: 'c', container: 'mkv' },
  { id: 'd', container: 'webm' },
];
`;

test('parseCodecContainers inverts the codec/container table', () => {
  const map = parseCodecContainers(CODEC_SOURCE);
  assert.deepEqual(map.get('mp4'), ['h264', 'h265', 'av1', 'other']);
  assert.deepEqual(map.get('mkv'), ['h264', 'h265', 'av1', 'other']);
  assert.deepEqual(map.get('webm'), ['av1']);
});

test('parseProfileCounts counts the built-in profiles per container', () => {
  const counts = parseProfileCounts(PROFILE_SOURCE);
  assert.equal(counts.get('mp4'), 2);
  assert.equal(counts.get('mkv'), 1);
  assert.equal(counts.get('webm'), 1);
});

test('targetContainer resolves the output container of a page', () => {
  assert.equal(targetContainer('mkv-to-mp4.md'), 'mp4');
  assert.equal(targetContainer('wmv-to-mkv.md'), 'mkv');
  assert.equal(targetContainer('mkv-to-mp3.md'), null);
  assert.equal(targetContainer('mp4.md', 'compress'), 'mp4');
  assert.equal(targetContainer('mp3.md', 'compress'), null);
});

test('renderNotes states the container codecs, the profile count and the quality caveat', () => {
  const notes = renderNotes('mp4', parseCodecContainers(CODEC_SOURCE), parseProfileCounts(PROFILE_SOURCE));
  assert.match(notes, /MP4 output can carry H\.264, H\.265, AV1 video\./);
  assert.match(notes, /2 built-in conversion profiles that output MP4/);
  assert.match(notes, /lossless stream copy is only possible/);
});

test('renderNotes handles containers without built-in profiles', () => {
  const notes = renderNotes('flv', parseCodecContainers(CODEC_SOURCE), parseProfileCounts(PROFILE_SOURCE));
  assert.match(notes, /no built-in profile that outputs FLV/);
  assert.match(notes, /FLV output can carry H\.264 video\./);
});

test('applyBlock inserts the block before the FAQ and replaces an existing block in place', () => {
  const block = buildBlock('mp4', parseCodecContainers(CODEC_SOURCE), parseProfileCounts(PROFILE_SOURCE));
  const page = '# Title\n\nIntro.\n\n## FAQ\n\nQ?\n';
  const inserted = applyBlock(page, block);
  assert.ok(inserted.indexOf('## Technical notes') < inserted.indexOf('## FAQ'));

  const replaced = applyBlock(inserted, buildBlock('mkv', parseCodecContainers(CODEC_SOURCE), parseProfileCounts(PROFILE_SOURCE)));
  assert.ok(!replaced.includes('MP4 output can carry'));
  assert.ok(replaced.includes('MKV output can carry'));
  assert.equal(replaced.match(/## Technical notes/g).length, 1);
});

test('applyBlock moves the block above the closing section when there is no FAQ', () => {
  const block = buildBlock('mp4', parseCodecContainers(CODEC_SOURCE), parseProfileCounts(PROFILE_SOURCE));
  const page = '# Title\n\nIntro.\n\n## Get Started\n\n- [Download](/download)\n';
  const updated = applyBlock(page, block);
  assert.ok(updated.indexOf('## Technical notes') < updated.indexOf('## Get Started'));
});

test('renderNotes localizes the labels and the sentences', () => {
  const codecs = parseCodecContainers(CODEC_SOURCE);
  const counts = parseProfileCounts(PROFILE_SOURCE);
  const german = renderNotes('mp4', codecs, counts, 'de');
  assert.match(german, /## Technische Hinweise/);
  assert.match(german, /\*\*Container-Support\*\*/);
  assert.match(german, /MP4-Ausgabe kann H\.264, H\.265, AV1-Video enthalten\./);
  const chinese = renderNotes('mp4', codecs, counts, 'zh');
  assert.match(chinese, /## 技术说明/);
  assert.match(chinese, /\*\*画质\*\*/);
  assert.match(chinese, /内置 2 个输出 MP4 的转换预设/);
});

test('applyBlock keeps the placement stable when applied twice', () => {
  const block = buildBlock('mp4', parseCodecContainers(CODEC_SOURCE), parseProfileCounts(PROFILE_SOURCE));
  const page = '# Title\n\nIntro.\n\n## FAQ\n\nQ?\n';
  const once = applyBlock(page, block);
  const twice = applyBlock(once, block);
  assert.equal(once, twice);
});
