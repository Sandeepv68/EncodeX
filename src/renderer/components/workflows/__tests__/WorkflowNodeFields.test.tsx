/**
 * @fileoverview Coverage for the per-node-kind property forms of the Workflows
 * inspector. Each form mirrors the settings of the matching standalone page and
 * writes its changes back through `updateOption`.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createWorkflowDefinition, createWorkflowNode } from '../../../../shared/workflows/defaults';
import { WORKFLOW_KIND } from '../../../../shared/workflows/types';
import type { WorkflowDefinition } from '../../../../shared/workflows/types';
import type { ConversionOptions } from '../../../../shared/types';
import { useWorkflowStore } from '../../../stores/workflowStore';
import WorkflowTranscodeFields from '../fields/WorkflowTranscodeFields';
import WorkflowExtractAudioFields from '../fields/WorkflowExtractAudioFields';
import WorkflowCutFields from '../fields/WorkflowCutFields';
import WorkflowRemuxFields from '../fields/WorkflowRemuxFields';
import WorkflowDemuxFields from '../fields/WorkflowDemuxFields';
import WorkflowCompressImageFields from '../fields/WorkflowCompressImageFields';

vi.mock('../../ProfileSelector', () => ({
  default: ({ onApplyProfile, onCreateNew }: { onApplyProfile: (profile: Record<string, unknown>) => void; onCreateNew: () => void }) => (
    <div>
      <button
        type="button"
        data-testid="mock-apply-profile"
        onClick={() =>
          onApplyProfile({
            videoCodec: 'libx264',
            audioCodec: 'aac',
            videoBitrate: '2000k',
            audioBitrate: '128k',
            crf: 23,
            scale: '1280x720',
            pixelFormat: 'yuv420p',
          })
        }
      >
        apply
      </button>
      <button type="button" data-testid="mock-create-profile" onClick={onCreateNew}>
        create
      </button>
    </div>
  ),
}));

vi.mock('../../ProfileEditorDialog', () => ({
  default: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <button type="button" data-testid="mock-profile-editor-close" onClick={onClose}>
        close
      </button>
    ) : null,
}));

/** Options rendered by the form under test. */
let options: ConversionOptions = {};

/** Spy that records every option write performed by a form. */
let updateOption: ReturnType<typeof vi.fn<(key: string, value: unknown) => void>>;

/** Form component under test. */
type FieldsForm = (props: { options: ConversionOptions; updateOption: (key: string, value: unknown) => void }) => ReactElement;

/** Renders a form with the current options and returns the spy. */
function renderForm(Form: FieldsForm): ReturnType<typeof vi.fn<(key: string, value: unknown) => void>> {
  updateOption = vi.fn();
  const Harness = () => {
    const [state, setState] = useState<ConversionOptions>(options);
    return (
      <Form
        options={state}
        updateOption={(key, value) => {
          updateOption(key, value);
          setState((previous) => ({ ...previous, [key]: value }));
        }}
      />
    );
  };
  render(<Harness />);
  return updateOption;
}

/** Opens a MUI select and clicks the option with the given label. */
async function chooseSelect(testId: string, optionName: string): Promise<void> {
  fireEvent.mouseDown(within(screen.getByTestId(testId)).getByRole('combobox'));
  const options = await screen.findAllByRole('option');
  fireEvent.click(options.find((option) => option.textContent === optionName) ?? options[0]);
}

/** Sets the value of a text-like input. */
function changeInput(testId: string, value: string): void {
  fireEvent.change(inputFor(testId), { target: { value } });
}

/** Adds a custom video filter through the shared filter section. */
function addCustomFilter(chain: string): void {
  changeInput('filters-custom-input', chain);
  fireEvent.click(screen.getByTestId('filters-add-custom'));
}

/** Finds the editable input behind a test id (MUI puts the id on the wrapper). */
function inputFor(testId: string): HTMLElement {
  const matches = screen.getAllByTestId(testId);
  const input = matches.find((element) => element.tagName === 'INPUT' || element.tagName === 'TEXTAREA');
  if (input) return input;
  const scope = within(matches[0]);
  return scope.queryByRole('textbox') ?? scope.getByRole('spinbutton');
}

/** Points the workflow store at an output node with the given container. */
function setOutputExtension(extension: string): void {
  const definition: WorkflowDefinition = createWorkflowDefinition('auto-1', 'Pipeline', 1, {
    graph: {
      nodes: [
        createWorkflowNode(
          'output-1',
          WORKFLOW_KIND.OUTPUT,
          { x: 3, y: 0 },
          { data: { kind: WORKFLOW_KIND.OUTPUT, path: `/out.${extension}`, extension } },
        ),
      ],
      edges: [],
    },
  });
  useWorkflowStore.setState({ activeDefinition: definition });
}

describe('workflow node property forms', () => {
  beforeEach(() => {
    options = {};
    updateOption = vi.fn();
    setOutputExtension('mkv');
  });

  it('edits every transcode setting', async () => {
    const update = renderForm(WorkflowTranscodeFields);

    // Filters need a re-encode, so they are added before lossless copy is on.
    addCustomFilter('fps=30');
    expect(update).toHaveBeenCalledWith('videoFilters', ['fps=30']);

    fireEvent.click(screen.getByTestId('mock-apply-profile'));
    expect(update).toHaveBeenCalledWith('videoCodec', 'libx264');
    expect(update).toHaveBeenCalledWith('audioCodec', 'aac');
    expect(update).toHaveBeenCalledWith('videoBitrate', '2000k');
    expect(update).toHaveBeenCalledWith('audioBitrate', '128k');
    expect(update).toHaveBeenCalledWith('qscale', 23);
    expect(update).toHaveBeenCalledWith('scale', '1280x720');
    expect(update).toHaveBeenCalledWith('pixelFormat', 'yuv420p');

    fireEvent.click(screen.getByTestId('mock-create-profile'));
    expect(screen.getByTestId('mock-profile-editor-close')).toBeTruthy();
    fireEvent.click(screen.getByTestId('mock-profile-editor-close'));
    expect(screen.queryByTestId('mock-profile-editor-close')).toBeNull();

    fireEvent.click(screen.getByLabelText('workflows.fields.copy'));
    expect(update).toHaveBeenCalledWith('copy', true);
    fireEvent.click(screen.getByLabelText('workflows.fields.hardwareAcceleration'));
    expect(update).toHaveBeenCalledWith('hardwareAcceleration', true);

    await chooseSelect('workflow-hwaccel-mode', 'settings.hwaccelModeEncode');
    expect(update).toHaveBeenCalledWith('hwaccelMode', 'encode');

    await chooseSelect('workflow-video-codec', 'H.264 (libx264)');
    expect(update).toHaveBeenCalledWith('videoCodec', 'libx264');

    await chooseSelect('workflow-audio-codec', 'AAC (native)');
    expect(update).toHaveBeenCalledWith('audioCodec', 'aac');

    await chooseSelect('workflow-video-bitrate', '4000k');
    expect(update).toHaveBeenCalledWith('videoBitrate', '4000k');

    await chooseSelect('workflow-audio-bitrate', '192k');
    expect(update).toHaveBeenCalledWith('audioBitrate', '192k');

    changeInput('workflow-qscale', '18');
    expect(update).toHaveBeenCalledWith('qscale', 18);
    changeInput('workflow-qscale', '');
    expect(update).toHaveBeenCalledWith('qscale', undefined);

    await chooseSelect('workflow-scale', '1280x720');
    expect(update).toHaveBeenCalledWith('scale', '1280x720');

    await chooseSelect('workflow-pixel-format', 'yuv420p');
    expect(update).toHaveBeenCalledWith('pixelFormat', 'yuv420p');

    await chooseSelect('workflow-rotation', 'convert.rotationDegrees');
    expect(update).toHaveBeenCalledWith('rotate', '90');

    fireEvent.click(screen.getByLabelText('workflows.fields.flipH'));
    expect(update).toHaveBeenCalledWith('flipH', true);

    fireEvent.click(screen.getByLabelText('workflows.fields.flipV'));
    expect(update).toHaveBeenCalledWith('flipV', true);
  });

  it('edits the extract audio settings', async () => {
    const update = renderForm(WorkflowExtractAudioFields);

    await chooseSelect('workflow-audio-codec', 'AAC (native)');
    expect(update).toHaveBeenCalledWith('audioCodec', 'aac');

    await chooseSelect('workflow-audio-bitrate', '320k');
    expect(update).toHaveBeenCalledWith('audioBitrate', '320k');
  });

  it('edits the cut settings and switches between end time and duration', () => {
    const update = renderForm(WorkflowCutFields);

    changeInput('workflow-start-time', '00:00:05');
    expect(update).toHaveBeenCalledWith('startTime', '00:00:05');

    changeInput('workflow-end-time', '00:00:10');
    expect(update).toHaveBeenCalledWith('endTime', '00:00:10');

    fireEvent.click(screen.getByLabelText('videoCut.useDuration'));
    expect(update).toHaveBeenCalledWith('endTime', undefined);

    changeInput('workflow-duration', '00:00:20');
    expect(update).toHaveBeenCalledWith('duration', '00:00:20');

    fireEvent.click(screen.getByLabelText('videoCut.useDuration'));
    expect(update).toHaveBeenCalledWith('duration', undefined);

    fireEvent.click(screen.getByLabelText('workflows.fields.includeAudio'));
    expect(update).toHaveBeenCalledWith('audio', false);
  });

  it('edits the remux settings', async () => {
    const update = renderForm(WorkflowRemuxFields);

    changeInput('workflow-map', '0:v:0\n0:a:1');
    expect(update).toHaveBeenCalledWith('map', ['0:v:0', '0:a:1']);

    fireEvent.click(screen.getByRole('button', { name: 'remux.addSubtitle' }));
    expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '', map: [], codec: 'subrip' }]);

    changeInput('workflow-subtitle-path-0', '/subs.srt');
    expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/subs.srt', map: [], codec: 'subrip' }]);

    await chooseSelect('workflow-subtitle-codec-0', 'ass');
    expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/subs.srt', map: [], codec: 'ass' }]);

    fireEvent.click(screen.getByRole('button', { name: 'remux.addAudioTrack' }));
    expect(update).toHaveBeenCalledWith('additionalInputs', [
      { path: '/subs.srt', map: [], codec: 'ass' },
      { path: '', map: [], codec: 'copy' },
    ]);

    changeInput('workflow-audio-path-1', '/extra.m4a');
    expect(update).toHaveBeenCalledWith('additionalInputs', [
      { path: '/subs.srt', map: [], codec: 'ass' },
      { path: '/extra.m4a', map: [], codec: 'copy' },
    ]);

    changeInput('workflow-audio-sync-1', '0.25');
    expect(update).toHaveBeenCalledWith('additionalInputs', [
      { path: '/subs.srt', map: [], codec: 'ass' },
      { path: '/extra.m4a', map: [], codec: 'copy', syncOffsetSeconds: 0.25 },
    ]);

    changeInput('workflow-cover-art', '/art.png');
    expect(update).toHaveBeenCalledWith('additionalInputs', [
      { path: '/subs.srt', map: [], codec: 'ass' },
      { path: '/extra.m4a', map: [], codec: 'copy', syncOffsetSeconds: 0.25 },
      { path: '/art.png', map: [], attachment: true },
    ]);

    fireEvent.click(screen.getByTestId('workflow-subtitle-remove-0'));
    expect(update).toHaveBeenCalledWith('additionalInputs', [
      { path: '/extra.m4a', map: [], codec: 'copy', syncOffsetSeconds: 0.25 },
      { path: '/art.png', map: [], attachment: true },
    ]);

    fireEvent.click(screen.getByTestId('workflow-audio-remove-0'));
    expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/art.png', map: [], attachment: true }]);

    changeInput('workflow-cover-art', '');
    expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/subs.srt', map: [], codec: 'ass' }]);

    fireEvent.click(screen.getByLabelText('remux.copyChapters'));
    expect(update).toHaveBeenCalledWith('copyChapters', false);

    changeInput('workflow-chapters-file', '/chapters.ffmeta');
    expect(update).toHaveBeenCalledWith('chaptersFile', '/chapters.ffmeta');

    changeInput('workflow-audio-sync', '0.5');
    expect(update).toHaveBeenCalledWith('audioSyncSeconds', 0.5);
    changeInput('workflow-audio-sync', '');
    expect(update).toHaveBeenCalledWith('audioSyncSeconds', undefined);

    addCustomFilter('fps=30');
    expect(update).toHaveBeenCalledWith('videoFilters', ['fps=30']);
  });

  it('stores cover art as a disposition for containers without attachment support', () => {
    setOutputExtension('mp4');
    const update = renderForm(WorkflowRemuxFields);

    changeInput('workflow-cover-art', '/art.png');
    expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/art.png', map: [], disposition: 'attached_pic' }]);
  });

  it('spans the add-track buttons across the full inspector width', () => {
    renderForm(WorkflowRemuxFields);

    for (const testId of ['workflow-add-subtitle', 'workflow-add-audio']) {
      expect(screen.getByTestId(testId).className).toContain('MuiButton-fullWidth');
    }
  });

  it('edits the demux targets and channel splitting', async () => {
    const update = renderForm(WorkflowDemuxFields);

    changeInput('workflow-map', '0:a:1');
    expect(update).toHaveBeenCalledWith('map', ['0:a:1']);

    await chooseSelect('workflow-video-target', '.mkv');
    expect(update).toHaveBeenCalledWith('videoCodec', 'mkv');

    await chooseSelect('workflow-audio-target', 'mp3');
    expect(update).toHaveBeenCalledWith('audioCodec', 'mp3');

    await chooseSelect('workflow-subtitle-target', 'srt');
    expect(update).toHaveBeenCalledWith('subtitleCodec', 'srt');

    fireEvent.click(screen.getByLabelText('demux.splitChannels'));
    expect(update).toHaveBeenCalledWith('audioFilters', ['pan=mono|c0=c0']);

    addCustomFilter('fps=30');
    expect(update).toHaveBeenCalledWith('videoFilters', ['fps=30']);
  });

  it('edits the image compression settings', async () => {
    const update = renderForm(WorkflowCompressImageFields);

    await chooseSelect('workflow-output-format', 'PNG');
    expect(update).toHaveBeenCalledWith('videoCodec', 'png');

    changeInput('workflow-quality', '12');
    expect(update).toHaveBeenCalledWith('qscale', 12);

    await chooseSelect('workflow-scale', '1280x720');
    expect(update).toHaveBeenCalledWith('scale', '1280x720');

    fireEvent.click(screen.getByLabelText('workflows.fields.keepAspectRatio'));
    expect(update).toHaveBeenCalledWith('keepAspectRatio', true);
  });
});
