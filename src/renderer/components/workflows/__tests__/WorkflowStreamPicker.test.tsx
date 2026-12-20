/**
 * @fileoverview Coverage for the source-stream picker of the Remux/Demux node
 * properties: the probed checkbox table when a file can be probed, and the raw
 * `-map` text field when it cannot.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createWorkflowDefinition, createWorkflowNode } from '../../../../shared/workflows/defaults';
import { WORKFLOW_KIND } from '../../../../shared/workflows/types';
import type { ConversionOptions } from '../../../../shared/types';
import { useWorkflowStore } from '../../../stores/workflowStore';
import WorkflowStreamPicker from '../fields/WorkflowStreamPicker';

const getMediaInfoMock = vi.mocked(window.electronAPI.getMediaInfo);

/** Options rendered by the picker under test. */
let options: ConversionOptions = {};

/** Spy that records every option write performed by the picker. */
let updateOption: ReturnType<typeof vi.fn<(key: string, value: unknown) => void>>;

/** Points the workflow store at an input node with the given path. */
function setSourcePath(path: string | undefined): void {
  const definition = createWorkflowDefinition('auto-1', 'Pipeline', 1, {
    graph: {
      nodes: [
        createWorkflowNode(
          'input-1',
          WORKFLOW_KIND.INPUT,
          { x: 0, y: 0 },
          {
            data: { kind: WORKFLOW_KIND.INPUT, path },
          },
        ),
      ],
      edges: [],
    },
  });
  useWorkflowStore.setState({ activeDefinition: definition, runtimeInputPath: null });
}

/** Renders the picker with the current options and returns the spy. */
function renderPicker(): ReturnType<typeof vi.fn<(key: string, value: unknown) => void>> {
  updateOption = vi.fn();
  const Harness = () => {
    const [state, setState] = useState<ConversionOptions>(options);
    return (
      <WorkflowStreamPicker
        value={state.map}
        onChange={(specs) => {
          updateOption('map', specs);
          setState((previous) => ({ ...previous, map: specs }));
        }}
        label="remux.streams"
        hint="remux.streamsHint"
        fieldId="workflow-map"
      />
    );
  };
  render(<Harness />);
  return updateOption;
}

/** Renders the picker with the split-channels column enabled. */
function renderSplitPicker(splitValues: string[]): ReturnType<typeof vi.fn<(key: string, value: unknown) => void>> {
  updateOption = vi.fn();
  const Harness = () => {
    const [state, setState] = useState<ConversionOptions>({ ...options, demuxSplitChannels: splitValues });
    return (
      <WorkflowStreamPicker
        value={state.map}
        onChange={(specs) => {
          updateOption('map', specs);
          setState((previous) => ({ ...previous, map: specs }));
        }}
        splitValues={state.demuxSplitChannels}
        onSplitChange={(specs) => {
          updateOption('demuxSplitChannels', specs);
          setState((previous) => ({ ...previous, demuxSplitChannels: specs }));
        }}
        label="demux.streams"
        hint="demux.streamsHint"
        fieldId="workflow-map"
      />
    );
  };
  render(<Harness />);
  return updateOption;
}

describe('workflow stream picker', () => {
  beforeEach(() => {
    options = {};
    updateOption = vi.fn();
    getMediaInfoMock.mockReset();
    setSourcePath('/in.mkv');
  });

  it('lists the probed streams as checkboxes', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [
        { index: 0, type: 'video', codec: 'h264' },
        { index: 1, type: 'audio', codec: 'aac', language: 'eng', channels: 2 },
      ],
    });

    renderPicker();

    await waitFor(() => expect(screen.getAllByTestId('workflow-stream-row')).toHaveLength(2));
    expect(screen.getByText('h264')).toBeTruthy();
    expect(screen.getByText('eng')).toBeTruthy();
  });

  it('writes the selected stream specs', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [
        { index: 0, type: 'video', codec: 'h264' },
        { index: 1, type: 'audio', codec: 'aac' },
      ],
    });

    renderPicker();

    await waitFor(() => expect(screen.getAllByTestId('workflow-stream-row')).toHaveLength(2));
    // Every stream starts checked, so clicking one drops it from the selection.
    fireEvent.click(screen.getByTestId('workflow-stream-0:v:0'));
    expect(updateOption).toHaveBeenCalledWith('map', ['0:a:0']);

    fireEvent.click(screen.getByTestId('workflow-stream-0:a:0'));
    expect(updateOption).toHaveBeenCalledWith('map', []);
  });

  it('keeps every stream or drops them all', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [
        { index: 0, type: 'video', codec: 'h264' },
        { index: 1, type: 'audio', codec: 'aac' },
      ],
    });

    renderPicker();

    await waitFor(() => expect(screen.getAllByTestId('workflow-stream-row')).toHaveLength(2));
    fireEvent.click(screen.getByTestId('workflow-streams-all'));
    expect(updateOption).toHaveBeenCalledWith('map', ['0:v:0', '0:a:0']);

    fireEvent.click(screen.getByTestId('workflow-streams-none'));
    expect(updateOption).toHaveBeenCalledWith('map', []);
  });

  it('shows a split channels column for the demux node', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [
        { index: 0, type: 'video', codec: 'h264' },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
        { index: 2, type: 'audio', codec: 'aac', channels: 1 },
      ],
    });

    renderSplitPicker([]);

    await waitFor(() => expect(screen.getAllByTestId('workflow-stream-row')).toHaveLength(3));
    expect(screen.getByText('demux.splitChannels')).toBeTruthy();
    expect(screen.queryByTestId('workflow-split-0:v:0')).toBeNull();
    expect(screen.getByTestId('workflow-split-0:a:0')).not.toBeDisabled();
    // A mono stream cannot be split into channels.
    expect(screen.getByTestId('workflow-split-0:a:1')).toBeDisabled();

    fireEvent.click(screen.getByTestId('workflow-split-0:a:0'));
    expect(updateOption).toHaveBeenCalledWith('demuxSplitChannels', ['0:a:0']);
  });

  it('falls back to the raw spec field when no file can be probed', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [],
    });

    renderPicker();

    await waitFor(() => expect(screen.getByTestId('workflow-map')).toBeTruthy());
    expect(screen.queryByTestId('workflow-stream-row')).toBeNull();
  });

  it('falls back to the raw spec field when the probe fails', async () => {
    getMediaInfoMock.mockRejectedValue(new Error('probe boom'));

    renderPicker();

    await waitFor(() => expect(screen.getByTestId('workflow-map')).toBeTruthy());
  });

  it('falls back to the raw spec field when the workflow has no input file', async () => {
    setSourcePath(undefined);
    getMediaInfoMock.mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [{ index: 0, type: 'video', codec: 'h264' }],
    });

    renderPicker();

    await waitFor(() => expect(screen.getByTestId('workflow-map')).toBeTruthy());
    expect(getMediaInfoMock).not.toHaveBeenCalled();
  });

  it('falls back to the raw spec field when the media probe is unavailable', async () => {
    const api = window.electronAPI as unknown as { getMediaInfo?: unknown };
    const original = api.getMediaInfo;
    api.getMediaInfo = undefined;
    try {
      renderPicker();
      await waitFor(() => expect(screen.getByTestId('workflow-map')).toBeTruthy());
      expect(getMediaInfoMock).not.toHaveBeenCalled();
    } finally {
      api.getMediaInfo = original;
    }
  });

  it('renders stream disposition badges', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [{ index: 0, type: 'audio', codec: 'aac', disposition: ['default', 'forced'] }],
    });

    renderPicker();

    await waitFor(() => expect(screen.getAllByTestId('workflow-stream-row')).toHaveLength(1));
    expect(screen.getByText('Default')).toBeTruthy();
    expect(screen.getByText('Forced')).toBeTruthy();
  });

  it('shows a dash for undetermined stream language', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [{ index: 0, type: 'audio', codec: 'aac', language: 'und' }],
    });

    renderPicker();

    await waitFor(() => expect(screen.getAllByTestId('workflow-stream-row')).toHaveLength(1));
    expect(screen.queryByText('und')).toBeNull();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });
});
