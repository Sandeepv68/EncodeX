/**
 * @fileoverview Coverage for selection-aware successor filtering of the
 * workflow node palette.
 */

import { describe, expect, it } from 'vitest';
import type { ConversionOptions } from '../../types';
import { createWorkflowDefinition, createWorkflowEdge, createWorkflowNode } from '../defaults';
import { WORKFLOW_KIND } from '../types';
import type { WorkflowMediaKind, WorkflowNode, WorkflowNodeKind } from '../types';
import { workflowPaletteNodeKinds } from '../next-kinds';

interface StepSpec {
  id: string;
  kind: WorkflowNodeKind;
  options?: ConversionOptions;
}

function operationNode(spec: StepSpec, index: number): WorkflowNode {
  const options = spec.options ?? {};
  if (spec.kind === 'input') return createWorkflowNode(spec.id, spec.kind, { x: index, y: 0 });
  if (spec.kind === 'output') {
    return createWorkflowNode(spec.id, spec.kind, { x: index, y: 0 }, { data: { kind: 'output', path: '/out.mkv' } });
  }
  return createWorkflowNode(
    spec.id,
    spec.kind,
    { x: index, y: 0 },
    {
      data: { kind: spec.kind, options } as WorkflowNode['data'],
    },
  );
}

/**
 * Builds a linear graph `input -> steps... -> output` (or `input -> output` when no steps).
 * @param {StepSpec[]} steps - Executable steps placed between input and output.
 * @param {WorkflowMediaKind} inputMediaKind - Media kind stored on the input node.
 * @param {boolean} includeOutput - Whether to include the output node.
 * @returns {ReturnType<typeof createWorkflowDefinition>} The workflow definition.
 */
function graph(steps: StepSpec[], inputMediaKind: WorkflowMediaKind = 'unknown', includeOutput = true) {
  const input = createWorkflowNode(
    'input',
    WORKFLOW_KIND.INPUT,
    { x: 0, y: 0 },
    {
      data: { kind: WORKFLOW_KIND.INPUT, path: '/in', mediaKind: inputMediaKind },
    },
  );
  const ops = steps.map((spec, index) => operationNode(spec, index + 1));
  const nodes = includeOutput
    ? [
        input,
        ...ops,
        createWorkflowNode(
          'output',
          WORKFLOW_KIND.OUTPUT,
          { x: steps.length + 1, y: 0 },
          {
            data: { kind: 'output', path: '/out.mkv' },
          },
        ),
      ]
    : [input, ...ops];
  const chainIds = nodes.map((node) => node.id);
  const edges = chainIds.slice(1).map((id, index) => createWorkflowEdge(chainIds[index], id, `e-${index}`));
  return createWorkflowDefinition('wf', 'Pipeline', 1, { graph: { nodes, edges } });
}

describe('workflowPaletteNodeKinds', () => {
  it('keeps legacy media-kind filtering when nothing is selected or selected id is unknown', () => {
    const unknown = graph([], 'unknown');
    expect(workflowPaletteNodeKinds(unknown, null)).toEqual([
      'input',
      'transcode',
      'extractAudio',
      'cut',
      'remux',
      'demux',
      'compressImage',
      'output',
    ]);
    expect(workflowPaletteNodeKinds(null, null)).toContain('input');

    const audio = graph([], 'audio');
    expect(workflowPaletteNodeKinds(audio, null)).toEqual(['input', 'transcode', 'extractAudio', 'cut', 'remux', 'demux', 'output']);
    expect(workflowPaletteNodeKinds(audio, 'missing-node')).toEqual(workflowPaletteNodeKinds(audio, null));

    const detectedOverrides = graph([], 'image');
    expect(workflowPaletteNodeKinds(detectedOverrides, null, 'video')).toContain('extractAudio');
    expect(workflowPaletteNodeKinds(detectedOverrides, null, 'video')).not.toContain('compressImage');
    expect(workflowPaletteNodeKinds(detectedOverrides, null, 'unknown')).toEqual(workflowPaletteNodeKinds(graph([], 'image'), null));
  });

  it('offers everything except input when input is selected and media kind is unknown', () => {
    const def = graph([], 'unknown');
    expect(workflowPaletteNodeKinds(def, 'input')).toEqual([
      'transcode',
      'extractAudio',
      'cut',
      'remux',
      'demux',
      'compressImage',
      'output',
    ]);
  });

  it('filters input successors by known input or detected media kind', () => {
    expect(workflowPaletteNodeKinds(graph([], 'video'), 'input')).toEqual(['transcode', 'extractAudio', 'cut', 'remux', 'demux', 'output']);
    expect(workflowPaletteNodeKinds(graph([], 'audio'), 'input')).toEqual(['transcode', 'extractAudio', 'cut', 'remux', 'demux', 'output']);
    expect(workflowPaletteNodeKinds(graph([], 'image'), 'input')).toEqual(['transcode', 'compressImage', 'output']);
    expect(workflowPaletteNodeKinds(graph([], 'unknown'), 'input', 'image')).toEqual(['transcode', 'compressImage', 'output']);
  });

  it('offers only output after extractAudio', () => {
    const def = graph([{ id: 'ea', kind: 'extractAudio' }], 'video');
    expect(workflowPaletteNodeKinds(def, 'ea')).toEqual(['output']);
  });

  it('offers only compressImage and output after compressImage', () => {
    const def = graph([{ id: 'ci', kind: 'compressImage' }], 'image');
    expect(workflowPaletteNodeKinds(def, 'ci')).toEqual(['compressImage', 'output']);
    expect(workflowPaletteNodeKinds(graph([{ id: 'ci', kind: 'compressImage' }], 'unknown'), 'ci')).toEqual(['compressImage', 'output']);
  });

  it('computes transcode successors from codec, audio, and video options', () => {
    const defaultTranscode = graph([{ id: 't1', kind: 'transcode' }], 'video');
    expect(workflowPaletteNodeKinds(defaultTranscode, 't1')).toEqual(['transcode', 'extractAudio', 'cut', 'remux', 'demux', 'output']);

    const noAudio = graph([{ id: 't1', kind: 'transcode', options: { audio: false } }], 'video');
    expect(workflowPaletteNodeKinds(noAudio, 't1')).toEqual(['transcode', 'cut', 'remux', 'demux', 'output']);

    const audioOnly = graph([{ id: 't1', kind: 'transcode', options: { video: false } }], 'video');
    expect(workflowPaletteNodeKinds(audioOnly, 't1')).toEqual(['output']);

    const noStreams = graph([{ id: 't1', kind: 'transcode', options: { video: false, audio: false } }], 'video');
    expect(workflowPaletteNodeKinds(noStreams, 't1')).toEqual(['output']);

    const afterAudioInput = graph([{ id: 't1', kind: 'transcode' }], 'audio');
    expect(workflowPaletteNodeKinds(afterAudioInput, 't1')).toEqual(['output']);

    const imageToVideo = graph([{ id: 't1', kind: 'transcode' }], 'image');
    expect(workflowPaletteNodeKinds(imageToVideo, 't1')).toEqual(['transcode', 'output']);

    const imageToImage = graph([{ id: 't1', kind: 'transcode', options: { videoCodec: 'png' } }], 'image');
    expect(workflowPaletteNodeKinds(imageToImage, 't1')).toEqual(['transcode', 'compressImage', 'output']);

    const imageCopy = graph([{ id: 't1', kind: 'transcode', options: { copy: true, videoCodec: 'libx264' } }], 'image');
    expect(workflowPaletteNodeKinds(imageCopy, 't1')).toEqual(['transcode', 'compressImage', 'output']);

    const imageNoCodec = graph([{ id: 't1', kind: 'transcode', options: { videoCodec: undefined } }], 'image');
    expect(workflowPaletteNodeKinds(imageNoCodec, 't1')).toEqual(['transcode', 'output']);
  });

  it('computes cut successors from the audio option and upstream media', () => {
    const keepAudio = graph([{ id: 'cut', kind: 'cut', options: { audio: true } }], 'video');
    expect(workflowPaletteNodeKinds(keepAudio, 'cut')).toEqual(['transcode', 'extractAudio', 'cut', 'remux', 'demux', 'output']);

    const dropAudio = graph([{ id: 'cut', kind: 'cut', options: { audio: false } }], 'video');
    expect(workflowPaletteNodeKinds(dropAudio, 'cut')).toEqual(['transcode', 'cut', 'remux', 'demux', 'output']);

    const afterAudio = graph([{ id: 'cut', kind: 'cut' }], 'audio');
    expect(workflowPaletteNodeKinds(afterAudio, 'cut')).toEqual(['output']);

    const noStreams = graph([{ id: 'cut', kind: 'cut', options: { video: false, audio: false } }], 'video');
    expect(workflowPaletteNodeKinds(noStreams, 'cut')).toEqual(['output']);
  });

  it('computes remux successors from map specs and additional inputs', () => {
    const plain = graph([{ id: 'rx', kind: 'remux' }], 'video');
    expect(workflowPaletteNodeKinds(plain, 'rx')).toEqual(['transcode', 'extractAudio', 'cut', 'remux', 'demux', 'output']);

    const emptyMap = graph(
      [{ id: 'rx', kind: 'remux', options: { map: [], additionalInputs: [{ path: '/art.jpg', map: [], attachment: true }] } }],
      'video',
    );
    expect(workflowPaletteNodeKinds(emptyMap, 'rx')).toContain('extractAudio');

    const videoOnly = graph([{ id: 'rx', kind: 'remux', options: { map: ['0:v:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(videoOnly, 'rx')).toEqual(['transcode', 'cut', 'remux', 'demux', 'output']);

    const audioOnly = graph([{ id: 'rx', kind: 'remux', options: { map: ['0:a:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(audioOnly, 'rx')).toEqual(['output']);

    const subtitleOnly = graph([{ id: 'rx', kind: 'remux', options: { map: ['0:s:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(subtitleOnly, 'rx')).toEqual(['output']);

    const untypedPrimary = graph([{ id: 'rx', kind: 'remux', options: { map: ['0', '0:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(untypedPrimary, 'rx')).toContain('extractAudio');

    const videoMapWithAudioTrack = graph(
      [
        {
          id: 'rx',
          kind: 'remux',
          options: {
            map: ['0:v:0'],
            additionalInputs: [{ path: '/commentary.m4a', map: [] }],
          },
        },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(videoMapWithAudioTrack, 'rx')).toContain('extractAudio');

    const videoMapWithCopyTrackFallback = graph(
      [
        {
          id: 'rx',
          kind: 'remux',
          options: { map: ['0:v:0'], additionalInputs: [{ path: '/audio.custom', map: [], codec: 'copy' }] },
        },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(videoMapWithCopyTrackFallback, 'rx')).toContain('extractAudio');

    const videoMapWithSubtitleExtra = graph(
      [
        {
          id: 'rx',
          kind: 'remux',
          options: { map: ['0:v:0'], additionalInputs: [{ path: '/subs.srt', map: [] }] },
        },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(videoMapWithSubtitleExtra, 'rx')).not.toContain('extractAudio');

    const subtitleFallbackExtra = graph(
      [
        {
          id: 'rx',
          kind: 'remux',
          options: { map: ['0:v:0'], additionalInputs: [{ path: '/notes.custom', map: [] }] },
        },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(subtitleFallbackExtra, 'rx')).not.toContain('extractAudio');

    const extraVideoSpecOnly = graph([{ id: 'rx', kind: 'remux', options: { map: ['1:v:0', '2:s:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(extraVideoSpecOnly, 'rx')).toEqual(['transcode', 'cut', 'remux', 'demux', 'output']);

    const extraVideoFileOnSubtitleMap = graph(
      [{ id: 'rx', kind: 'remux', options: { map: ['0:s:0'], additionalInputs: [{ path: '/clip.mp4', map: [] }] } }],
      'video',
    );
    expect(workflowPaletteNodeKinds(extraVideoFileOnSubtitleMap, 'rx')).toContain('transcode');

    const attachedPicMapDisablesDefaultVideo = graph(
      [{ id: 'rx', kind: 'remux', options: { map: [], additionalInputs: [{ path: '/art.jpg', map: [], disposition: 'attached_pic' }] } }],
      'video',
    );
    expect(workflowPaletteNodeKinds(attachedPicMapDisablesDefaultVideo, 'rx')).toEqual(['output']);

    const remuxFlags = graph([{ id: 'rx', kind: 'remux', options: { audio: false, video: false } }], 'video');
    expect(workflowPaletteNodeKinds(remuxFlags, 'rx')).toEqual(['output']);

    const missingPrimaryVideoStream = graph([{ id: 'rx', kind: 'remux', options: { map: ['0:v:0'] } }], 'audio');
    expect(workflowPaletteNodeKinds(missingPrimaryVideoStream, 'rx')).toEqual(['output']);

    const extraOnlyAudioTag = graph([{ id: 'rx', kind: 'remux', options: { map: ['1:a:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(extraOnlyAudioTag, 'rx')).toEqual(['output']);
  });

  it('computes demux successors only when a single file output is guaranteed', () => {
    const defaultMultiTarget = graph([{ id: 'dx', kind: 'demux' }], 'video');
    expect(workflowPaletteNodeKinds(defaultMultiTarget, 'dx')).toEqual(['output']);

    const singleVideo = graph([{ id: 'dx', kind: 'demux', options: { map: ['0:v:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(singleVideo, 'dx')).toEqual(['transcode', 'cut', 'remux', 'demux', 'output']);

    const dedupedVideoSpecs = graph([{ id: 'dx', kind: 'demux', options: { map: ['0:v', '0:v:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(dedupedVideoSpecs, 'dx')).toEqual(['transcode', 'cut', 'remux', 'demux', 'output']);

    const multiVideo = graph([{ id: 'dx', kind: 'demux', options: { map: ['0:v:0', '0:v:1'] } }], 'video');
    expect(workflowPaletteNodeKinds(multiVideo, 'dx')).toEqual(['output']);

    const audioTarget = graph([{ id: 'dx', kind: 'demux', options: { map: ['0:a:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(audioTarget, 'dx')).toEqual(['output']);

    const subtitleTarget = graph([{ id: 'dx', kind: 'demux', options: { map: ['0:s:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(subtitleTarget, 'dx')).toEqual(['output']);

    const splitChannels = graph([{ id: 'dx', kind: 'demux', options: { map: ['0:a:0'], demuxSplitChannels: ['0:a:0'] } }], 'video');
    expect(workflowPaletteNodeKinds(splitChannels, 'dx')).toEqual(['output']);

    const splitFilter = graph([{ id: 'dx', kind: 'demux', options: { audioFilters: ['pan=mono|c0=c0'] } }], 'unknown');
    expect(workflowPaletteNodeKinds(splitFilter, 'dx')).toEqual(['output']);

    const whitespaceSplitIgnored = graph([{ id: 'dx', kind: 'demux', options: { map: ['0:v:0'], demuxSplitChannels: ['   '] } }], 'video');
    expect(workflowPaletteNodeKinds(whitespaceSplitIgnored, 'dx')).toContain('transcode');

    const invalidSpecsOnly = graph(
      [
        {
          id: 'dx',
          kind: 'demux',
          options: {
            map: ['1:v:0', '0:x:0', '0:v:abc', '0:v:999999999999999999999', '0:v:0:1', '0:v:', '0:v:-1'],
          },
        },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(invalidSpecsOnly, 'dx')).toEqual(['output']);

    const defaultAfterAudiolessVideo = graph(
      [
        { id: 't1', kind: 'transcode', options: { audio: false } },
        { id: 'dx', kind: 'demux' },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(defaultAfterAudiolessVideo, 'dx')).toEqual(['transcode', 'cut', 'remux', 'demux', 'output']);

    const subtitleOnlyThenDemux = graph(
      [
        { id: 'dx1', kind: 'demux', options: { map: ['0:s:0'] } },
        { id: 'dx2', kind: 'demux' },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(subtitleOnlyThenDemux, 'dx2')).toEqual(['output']);

    const videoMapWithoutIncomingVideo = graph(
      [
        { id: 'ea', kind: 'extractAudio' },
        { id: 'dx', kind: 'demux', options: { map: ['0:v:0'] } },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(videoMapWithoutIncomingVideo, 'dx')).toEqual(['output']);
  });

  it('propagates broken chains from upstream multi-target demux to downstream nodes', () => {
    const def = graph(
      [
        { id: 'dx', kind: 'demux' },
        { id: 't1', kind: 'transcode' },
        { id: 'ci', kind: 'compressImage' },
      ],
      'video',
    );
    expect(workflowPaletteNodeKinds(def, 't1')).toEqual(['output']);
    expect(workflowPaletteNodeKinds(def, 'ci')).toEqual(['output']);
  });

  it('inserts compatible kinds before a selected output based on its predecessor', () => {
    const afterTranscode = graph([{ id: 't1', kind: 'transcode' }], 'video');
    expect(workflowPaletteNodeKinds(afterTranscode, 'output')).toEqual(['transcode', 'extractAudio', 'cut', 'remux', 'demux']);

    const afterExtractAudio = graph([{ id: 'ea', kind: 'extractAudio' }], 'video');
    expect(workflowPaletteNodeKinds(afterExtractAudio, 'output')).toEqual([]);

    const directlyAfterInput = graph([], 'unknown');
    expect(workflowPaletteNodeKinds(directlyAfterInput, 'output')).toEqual([
      'transcode',
      'extractAudio',
      'cut',
      'remux',
      'demux',
      'compressImage',
    ]);

    const afterCompressImage = graph([{ id: 'ci', kind: 'compressImage' }], 'image');
    expect(workflowPaletteNodeKinds(afterCompressImage, 'output')).toEqual(['transcode', 'compressImage']);
  });

  it('handles output nodes with missing direct edges, missing predecessors, and non-chain selected nodes', () => {
    const disconnectedChain = graph([{ id: 't1', kind: 'transcode' }], 'video');
    disconnectedChain.graph.edges = disconnectedChain.graph.edges.filter((edge) => edge.target !== 'output');
    expect(workflowPaletteNodeKinds(disconnectedChain, 'output')).toContain('transcode');

    const isolatedOutput = createWorkflowDefinition('iso', 'Isolated', 1, {
      graph: {
        nodes: [createWorkflowNode('output', WORKFLOW_KIND.OUTPUT, { x: 0, y: 0 }, { data: { kind: 'output', path: '/o' } })],
        edges: [],
      },
    });
    expect(workflowPaletteNodeKinds(isolatedOutput, 'output')).toEqual([
      'transcode',
      'extractAudio',
      'cut',
      'remux',
      'demux',
      'compressImage',
    ]);

    const invalidIdOp = graph([], 'video');
    const weirdNode = createWorkflowNode(
      'bad id with spaces',
      WORKFLOW_KIND.CUT,
      { x: 3, y: 3 },
      {
        data: { kind: 'cut', options: { audio: false } },
      },
    );
    invalidIdOp.graph.nodes.push(weirdNode);
    invalidIdOp.graph.edges.push(createWorkflowEdge('input', 'bad id with spaces', 'weird-edge'));
    expect(workflowPaletteNodeKinds(invalidIdOp, 'bad id with spaces')).toEqual([
      'transcode',
      'extractAudio',
      'cut',
      'remux',
      'demux',
      'output',
    ]);
  });

  it('keeps canonical order and never offers input after an operation or output', () => {
    const canonicalOrder: WorkflowNodeKind[] = ['input', 'transcode', 'extractAudio', 'cut', 'remux', 'demux', 'compressImage', 'output'];
    const def = graph(
      [
        { id: 'rx', kind: 'remux' },
        { id: 'dx', kind: 'demux', options: { map: ['0:v:0'] } },
      ],
      'unknown',
    );
    for (const selectedId of ['rx', 'dx', 'output']) {
      const kinds = workflowPaletteNodeKinds(def, selectedId);
      expect(kinds).not.toContain('input');
      expect(kinds).toEqual(canonicalOrder.filter((kind) => kinds.includes(kind)));
    }
  });
});
