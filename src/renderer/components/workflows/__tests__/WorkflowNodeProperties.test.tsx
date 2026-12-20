/**
 * @fileoverview Coverage for the workflow node properties that are not part of
 * the per-kind forms: the operation-kind dispatch, the inspector fields of the
 * input/output nodes, and the media preview on the canvas node card.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { createWorkflowDefinition, createWorkflowNode } from '../../../../shared/workflows/defaults';
import { WORKFLOW_KIND } from '../../../../shared/workflows/types';
import type { WorkflowDefinition, WorkflowNodeKind } from '../../../../shared/workflows/types';
import type { OperationNodeData } from '../../../../shared/workflows/types';
import { useWorkflowStore } from '../../../stores/workflowStore';
import WorkflowOperationFields from '../WorkflowOperationFields';
import WorkflowInspector from '../WorkflowInspector';
import InputNode from '../nodes/InputNode';
import OutputNode from '../nodes/OutputNode';

vi.mock('@xyflow/react', async () => {
  const React = await import('react');
  const passthrough = ({ children }: { children?: React.ReactNode }) => React.createElement('div', null, children);
  return {
    ReactFlow: (props: Record<string, unknown>) => React.createElement('div', { 'data-testid': 'react-flow' }),
    Background: passthrough,
    Controls: passthrough,
    MiniMap: passthrough,
    useReactFlow: () => ({ screenToFlowPosition: (point: { x: number; y: number }) => point }),
    Handle: () => React.createElement('div'),
    Position: { Left: 'left', Right: 'right' },
    MarkerType: { ArrowClosed: 'arrowclosed', Arrow: 'arrow' },
  };
});

/** Finds the editable input behind a test id (MUI puts the id on the wrapper). */
function inputFor(testId: string): HTMLElement {
  const matches = screen.getAllByTestId(testId);
  const input = matches.find((element) => element.tagName === 'INPUT' || element.tagName === 'TEXTAREA');
  if (input) return input;
  const scope = within(matches[0]);
  return scope.queryByRole('textbox') ?? scope.getByRole('spinbutton');
}

/** Builds a workflow whose selected node has the given kind. */
function definitionWith(kind: WorkflowNodeKind): WorkflowDefinition {
  return createWorkflowDefinition('auto-1', 'Pipeline', 1, {
    graph: {
      nodes: [
        createWorkflowNode(
          'input-1',
          WORKFLOW_KIND.INPUT,
          { x: 0, y: 0 },
          {
            data: { kind: WORKFLOW_KIND.INPUT, path: '/in.mp4', mediaKind: 'video' },
          },
        ),
        createWorkflowNode(
          'op-1',
          kind as 'transcode' | 'extractAudio' | 'cut' | 'remux' | 'demux' | 'compressImage',
          { x: 2, y: 0 },
          {
            data: {
              kind: kind as 'transcode' | 'extractAudio' | 'cut' | 'remux' | 'demux' | 'compressImage',
              backend: 'FFMPEG',
              options: {},
            },
          },
        ),
        createWorkflowNode(
          'output-1',
          WORKFLOW_KIND.OUTPUT,
          { x: 3, y: 0 },
          {
            data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mp4', extension: 'mp4' },
          },
        ),
      ],
      edges: [],
    },
  });
}

/** Selects a node in the store so the inspector renders it. */
function selectNode(id: string, definition: WorkflowDefinition): void {
  useWorkflowStore.setState({ activeDefinition: definition, selectedNodeId: id });
}

describe('workflow node properties', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['transcode', 'workflows.fields.videoCodec'],
    ['extractAudio', 'workflows.fields.audioCodec'],
    ['cut', 'workflows.fields.startTime'],
    ['remux', 'remux.streams'],
    ['demux', 'demux.streams'],
    ['compressImage', 'workflows.fields.keepAspectRatio'],
  ])('renders the %s property form', async (kind, expectedLabel) => {
    const definition = definitionWith(kind as WorkflowNodeKind);
    selectNode('op-1', definition);
    render(<WorkflowOperationFields node={definition.graph.nodes[1]} defaultBackend="FFMPEG" />);
    expect(screen.getByText(expectedLabel)).toBeTruthy();
    // The codec picker resolves its options asynchronously.
    await act(async () => {
      await Promise.resolve();
    });
  });

  it('stores the demux split channels selection on the node', async () => {
    vi.mocked(window.electronAPI.getMediaInfo).mockResolvedValue({
      file: '/in.mp4',
      format: 'mp4',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [
        { index: 0, type: 'video', codec: 'h264' },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
      ],
    });
    const definition = definitionWith(WORKFLOW_KIND.DEMUX);
    selectNode('op-1', definition);
    render(<WorkflowInspector />);

    const split = await screen.findByTestId('workflow-split-0:a:0');
    fireEvent.click(split);

    const node = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((entry) => entry.id === 'op-1');
    const options = (node?.data as OperationNodeData | undefined)?.options;
    expect(options?.demuxSplitChannels).toEqual(['0:a:0']);
    expect(options?.audioFilters).toEqual(['pan=mono|c0=c0']);
    expect((split as HTMLInputElement).checked).toBe(true);
  });

  it('renames the selected node', () => {
    const definition = definitionWith(WORKFLOW_KIND.TRANSCODE);
    selectNode('op-1', definition);
    render(<WorkflowInspector />);

    fireEvent.change(inputFor('workflow-node-label'), { target: { value: 'Encode' } });
    const node = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((entry) => entry.id === 'op-1');
    expect(node?.label).toBe('Encode');
  });

  it('renders no operation form for a node kind without one', () => {
    const definition = definitionWith(WORKFLOW_KIND.TRANSCODE);
    const output = definition.graph.nodes[2];
    const props = {
      node: { ...output, data: { kind: 'output', path: '/out.mp4' } },
      defaultBackend: 'FFMPEG',
    } as unknown as ComponentProps<typeof WorkflowOperationFields>;
    render(<WorkflowOperationFields {...props} />);
    expect(screen.queryByText('workflows.fields.videoCodec')).toBeNull();
    expect(screen.queryByText('workflows.fields.map')).toBeNull();
  });

  it('edits the input node path, media kind, and browse action', () => {
    const definition = definitionWith(WORKFLOW_KIND.TRANSCODE);
    selectNode('input-1', definition);
    const onBrowseInput = vi.fn();
    render(<WorkflowInspector onBrowseInput={onBrowseInput} />);

    fireEvent.change(inputFor('workflow-input-path'), { target: { value: '/other.mov' } });
    const input = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'input-1');
    expect(input?.data).toMatchObject({ kind: 'input', path: '/other.mov' });

    fireEvent.mouseDown(within(screen.getByTestId('workflow-media-kind')).getByRole('combobox'));
    fireEvent.click(screen.getByRole('option', { name: 'workflows.mediaKind.audio' }));
    const updated = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'input-1');
    expect(updated?.data).toMatchObject({ kind: 'input', mediaKind: 'audio' });

    fireEvent.click(screen.getByTestId('workflow-browse-input'));
    expect(onBrowseInput).toHaveBeenCalledWith('input-1');
  });

  it('edits the output node path and extension', () => {
    const definition = definitionWith(WORKFLOW_KIND.TRANSCODE);
    selectNode('output-1', definition);
    render(<WorkflowInspector />);

    fireEvent.change(inputFor('workflow-output-path'), { target: { value: '/final.mkv' } });
    fireEvent.change(inputFor('workflow-output-extension'), { target: { value: 'mkv' } });
    const output = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'output-1');
    expect(output?.data).toMatchObject({ kind: 'output', path: '/final.mkv', extension: 'mkv' });
  });

  it('fills in the output extension from the path and browses for a destination', () => {
    const definition = definitionWith(WORKFLOW_KIND.TRANSCODE);
    selectNode('output-1', definition);
    const onBrowseOutput = vi.fn();
    render(<WorkflowInspector onBrowseOutput={onBrowseOutput} />);

    fireEvent.change(inputFor('workflow-output-path'), { target: { value: '/final.mkv' } });
    const output = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((node) => node.id === 'output-1');
    expect(output?.data).toMatchObject({ kind: 'output', path: '/final.mkv', extension: 'mkv' });

    fireEvent.click(screen.getByTestId('workflow-browse-output'));
    expect(onBrowseOutput).toHaveBeenCalledWith('output-1');
  });

  it('shows the media kind of the selected input node', () => {
    const definition = definitionWith(WORKFLOW_KIND.TRANSCODE);
    selectNode('input-1', definition);
    useWorkflowStore.setState({ detectedMediaKind: 'video' });
    render(<WorkflowInspector />);
    expect(screen.getAllByText('workflows.mediaKind.video').length).toBeGreaterThan(0);
  });

  it('renders a video thumbnail for an input node', async () => {
    const api = window.electronAPI as unknown as Record<string, unknown>;
    (api.getVideoPreview as ReturnType<typeof vi.fn>).mockResolvedValue('data:image/png;base64,AAA');

    render(
      <InputNode
        {...({
          id: 'input-1',
          selected: false,
          data: {
            workflowNode: createWorkflowNode(
              'input-1',
              'input',
              { x: 0, y: 0 },
              {
                data: { kind: 'input', path: '/in.mp4', mediaKind: 'video' },
              },
            ),
            label: 'Source clip',
            issueCodes: [],
          },
        } as unknown as ComponentProps<typeof InputNode>)}
      />,
    );

    const image = await screen.findByAltText('');
    expect(image).toHaveAttribute('src', 'data:image/png;base64,AAA');
    expect(api.getVideoPreview).toHaveBeenCalledWith('/in.mp4');
  });

  it('falls back to a placeholder icon when no preview can be generated', async () => {
    const api = window.electronAPI as unknown as Record<string, unknown>;
    (api.getImagePreview as ReturnType<typeof vi.fn>).mockResolvedValue(null);

    render(
      <InputNode
        {...({
          id: 'input-1',
          selected: false,
          data: {
            workflowNode: createWorkflowNode(
              'input-1',
              'input',
              { x: 0, y: 0 },
              {
                data: { kind: 'input', path: '/in.png', mediaKind: 'image' },
              },
            ),
            label: 'Source image',
            issueCodes: [],
          },
        } as unknown as ComponentProps<typeof InputNode>)}
      />,
    );

    await vi.waitFor(() => expect(api.getImagePreview).toHaveBeenCalledWith('/in.png'));
    expect(screen.queryByAltText('')).toBeNull();
  });

  it('shows an audio icon instead of a thumbnail', () => {
    render(
      <InputNode
        {...({
          id: 'input-1',
          selected: false,
          data: {
            workflowNode: createWorkflowNode(
              'input-1',
              'input',
              { x: 0, y: 0 },
              {
                data: { kind: 'input', path: '/in.mp3', mediaKind: 'audio' },
              },
            ),
            label: 'Source audio',
            issueCodes: [],
          },
        } as unknown as ComponentProps<typeof InputNode>)}
      />,
    );
    const card = screen.getByTestId('workflow-canvas-node-input-1');
    expect(within(card).queryByAltText('')).toBeNull();
    expect(card.textContent).toContain('workflows.mediaKind.audio');
  });

  it('lists the output path and extension of an output node', () => {
    render(
      <OutputNode
        {...({
          id: 'output-1',
          selected: false,
          data: {
            workflowNode: createWorkflowNode(
              'output-1',
              'output',
              { x: 0, y: 0 },
              {
                data: { kind: 'output', path: '/out.mkv', extension: 'mkv' },
              },
            ),
            label: 'Result',
            issueCodes: [],
          },
        } as unknown as ComponentProps<typeof OutputNode>)}
      />,
    );
    const card = screen.getByTestId('workflow-canvas-node-output-1');
    expect(card.textContent).toContain('/out.mkv');
    expect(card.textContent).toContain('mkv');
  });
});
