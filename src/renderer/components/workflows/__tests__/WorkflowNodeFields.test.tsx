/**
 * @fileoverview Coverage for the per-node-kind property forms of the Workflows
 * inspector. Each form mirrors the settings of the matching standalone page and
 * writes its changes back through `updateOption`.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useState } from 'react';
import type { ReactElement } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createWorkflowDefinition, createWorkflowNode } from '../../../../shared/workflows/defaults';
import { WORKFLOW_KIND } from '../../../../shared/workflows/types';
import { AUDIO_EXTENSIONS, SUBTITLE_EXTENSIONS } from '../../../../shared/file-extensions';
import { clearPreviewCache } from '../../../utils/preview-cache';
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

/** Points the workflow store at an input file the stream picker can probe. */
function setSourcePath(path: string): void {
  const definition: WorkflowDefinition = createWorkflowDefinition('auto-1', 'Pipeline', 1, {
    graph: {
      nodes: [
        createWorkflowNode('input-1', WORKFLOW_KIND.INPUT, { x: 0, y: 0 }, { data: { kind: WORKFLOW_KIND.INPUT, path } }),
        createWorkflowNode(
          'output-1',
          WORKFLOW_KIND.OUTPUT,
          { x: 3, y: 0 },
          { data: { kind: WORKFLOW_KIND.OUTPUT, path: '/out.mkv', extension: 'mkv' } },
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
    clearPreviewCache();
    vi.mocked(window.electronAPI.selectFiles).mockReset().mockResolvedValue([]);
    vi.mocked(window.electronAPI.selectFile).mockReset().mockResolvedValue(null);
    vi.mocked(window.electronAPI.getMediaInfo).mockReset().mockResolvedValue({
      file: '',
      format: '',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [],
    });
    vi.mocked(window.electronAPI.getImagePreview).mockReset().mockResolvedValue(null);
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
    vi.mocked(window.electronAPI.selectFiles).mockResolvedValueOnce(['/subs.srt']);
    const update = renderForm(WorkflowRemuxFields);

    changeInput('workflow-map', '0:v:0\n0:a:1');
    expect(update).toHaveBeenCalledWith('map', ['0:v:0', '0:a:1']);

    fireEvent.click(screen.getByRole('button', { name: 'remux.addSubtitle' }));
    await waitFor(() =>
      expect(window.electronAPI.selectFiles).toHaveBeenCalledWith([{ name: 'Subtitle Files', extensions: [...SUBTITLE_EXTENSIONS] }]),
    );
    await waitFor(() => expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/subs.srt', map: ['1:0'], codec: 'subrip' }]));

    await chooseSelect('workflow-subtitle-codec-0', 'ass');
    expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/subs.srt', map: ['1:0'], codec: 'ass' }]);

    vi.mocked(window.electronAPI.selectFiles).mockResolvedValueOnce(['/extra.m4a']);
    fireEvent.click(screen.getByRole('button', { name: 'remux.addAudioTrack' }));
    await waitFor(() =>
      expect(window.electronAPI.selectFiles).toHaveBeenCalledWith([{ name: 'Audio Files', extensions: [...AUDIO_EXTENSIONS] }]),
    );
    await waitFor(() => expect(window.electronAPI.getMediaInfo).toHaveBeenCalledWith('/extra.m4a', 'FFMPEG'));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('additionalInputs', [
        { path: '/subs.srt', map: ['1:0'], codec: 'ass' },
        { path: '/extra.m4a', map: ['2:0'], codec: 'copy' },
      ]),
    );

    expect(screen.getByLabelText('remux.addedTrackDelay')).toHaveAttribute('step', '0.1');
    expect(screen.getByTestId('workflow-audio-sync-0')).toHaveAttribute('aria-label', 'remux.addedTrackDelay');
    expect(screen.queryByPlaceholderText('0.0')).not.toBeInTheDocument();
    expect(screen.getByTestId('workflow-subtitle-remove-0')).toHaveAttribute('aria-label', 'remux.removeSubtitle');
    expect(screen.getByTestId('workflow-audio-remove-0')).toHaveClass('MuiIconButton-root');
    expect(screen.getByTestId('workflow-audio-remove-0')).toHaveAttribute('aria-label', 'remux.removeAudioTrack');
    changeInput('workflow-audio-sync-0', '0.25');
    expect(update).toHaveBeenCalledWith('additionalInputs', [
      { path: '/subs.srt', map: ['1:0'], codec: 'ass' },
      { path: '/extra.m4a', map: ['2:0'], codec: 'copy', syncOffsetSeconds: 0.25 },
    ]);

    vi.mocked(window.electronAPI.selectFile).mockResolvedValueOnce('/art.png');
    fireEvent.click(screen.getByTestId('workflow-cover-art'));
    await waitFor(() =>
      expect(window.electronAPI.selectFile).toHaveBeenCalledWith([{ name: 'remux.thumbnail', extensions: ['jpg', 'jpeg', 'png'] }]),
    );
    expect(update).toHaveBeenCalledWith('additionalInputs', [
      { path: '/subs.srt', map: ['1:0'], codec: 'ass' },
      { path: '/extra.m4a', map: ['2:0'], codec: 'copy', syncOffsetSeconds: 0.25 },
      { path: '/art.png', map: [], attachment: true },
    ]);

    fireEvent.click(screen.getByTestId('workflow-subtitle-remove-0'));
    expect(update).toHaveBeenCalledWith('additionalInputs', [
      { path: '/extra.m4a', map: ['1:0'], codec: 'copy', syncOffsetSeconds: 0.25 },
      { path: '/art.png', map: [], attachment: true },
    ]);

    fireEvent.click(screen.getByTestId('workflow-audio-remove-0'));
    expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/art.png', map: [], attachment: true }]);

    fireEvent.click(screen.getByTestId('workflow-remove-cover-art'));
    expect(update).toHaveBeenCalledWith('additionalInputs', undefined);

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

  it('adds every picked file with sequential input maps, like the Remux page', async () => {
    vi.mocked(window.electronAPI.selectFiles).mockResolvedValueOnce(['/one.srt', '/two.ass']).mockResolvedValueOnce(['/commentary.m4a']);
    const update = renderForm(WorkflowRemuxFields);

    fireEvent.click(screen.getByTestId('workflow-add-subtitle'));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('additionalInputs', [
        { path: '/one.srt', map: ['1:0'], codec: 'subrip' },
        { path: '/two.ass', map: ['2:0'], codec: 'subrip' },
      ]),
    );

    fireEvent.click(screen.getByTestId('workflow-add-audio'));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('additionalInputs', [
        { path: '/one.srt', map: ['1:0'], codec: 'subrip' },
        { path: '/two.ass', map: ['2:0'], codec: 'subrip' },
        { path: '/commentary.m4a', map: ['3:0'], codec: 'copy' },
      ]),
    );
  });

  it('probes added audio tracks and shows the same file details as the Remux page', async () => {
    vi.mocked(window.electronAPI.selectFiles).mockResolvedValueOnce(['/music/commentary.m4a', '/music/score.flac']);
    vi.mocked(window.electronAPI.getMediaInfo).mockImplementation(async (file) => ({
      file,
      format: 'm4a',
      size: 1,
      duration: 60,
      bitrate: '128k',
      streams: file === '/music/commentary.m4a' ? [{ index: 0, type: 'audio', codec: 'aac', channels: 2, language: 'eng' }] : [],
    }));
    const update = renderForm(WorkflowRemuxFields);

    fireEvent.click(screen.getByTestId('workflow-add-audio'));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('additionalInputs', [
        { path: '/music/commentary.m4a', map: ['1:0'], codec: 'copy' },
        { path: '/music/score.flac', map: ['2:0'], codec: 'copy' },
      ]),
    );
    expect(window.electronAPI.getMediaInfo).toHaveBeenCalledWith('/music/commentary.m4a', 'FFMPEG');
    expect(window.electronAPI.getMediaInfo).toHaveBeenCalledWith('/music/score.flac', 'FFMPEG');
    const audioPath = screen.getByTestId('workflow-audio-path-0');
    const audioInfo = screen.getByTestId('workflow-audio-info-0');
    expect(audioPath).toHaveTextContent('commentary.m4a');
    expect(audioPath).toHaveAttribute('title', 'commentary.m4a • aac 2ch');
    expect(audioInfo).toHaveTextContent('aac • 2ch • eng');
    expect(audioInfo.parentElement).toBe(audioPath.parentElement);
    expect(audioPath.parentElement).toHaveStyle('display: flex');
    expect(screen.queryByTestId('workflow-audio-info-1')).not.toBeInTheDocument();
  });

  it('keeps a track whose media info cannot be probed', async () => {
    vi.mocked(window.electronAPI.selectFiles).mockResolvedValueOnce(['/music/broken.m4a']);
    vi.mocked(window.electronAPI.getMediaInfo).mockRejectedValueOnce(new Error('probe failed'));
    const update = renderForm(WorkflowRemuxFields);

    fireEvent.click(screen.getByTestId('workflow-add-audio'));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/music/broken.m4a', map: ['1:0'], codec: 'copy' }]),
    );
    // The track is added, but it carries no probed details.
    expect(screen.getByTestId('workflow-audio-path-0')).toHaveTextContent('broken.m4a');
    expect(screen.queryByTestId('workflow-audio-info-0')).not.toBeInTheDocument();
  });

  it('does not add a track when the file picker is cancelled', async () => {
    vi.mocked(window.electronAPI.selectFiles).mockResolvedValueOnce([]);
    const update = renderForm(WorkflowRemuxFields);

    fireEvent.click(screen.getByTestId('workflow-add-subtitle'));
    await waitFor(() => expect(window.electronAPI.selectFiles).toHaveBeenCalledTimes(1));

    expect(update).not.toHaveBeenCalledWith('additionalInputs', expect.anything());
  });

  it('stores cover art as a disposition for containers without attachment support', async () => {
    setOutputExtension('mp4');
    vi.mocked(window.electronAPI.selectFile).mockResolvedValueOnce('/art.png');
    const update = renderForm(WorkflowRemuxFields);

    fireEvent.click(screen.getByTestId('workflow-cover-art'));
    await waitFor(() =>
      expect(update).toHaveBeenCalledWith('additionalInputs', [{ path: '/art.png', map: [], disposition: 'attached_pic' }]),
    );
  });

  it('browses for cover art and previews the selected image', async () => {
    vi.mocked(window.electronAPI.selectFile).mockResolvedValueOnce('/art.png');
    vi.mocked(window.electronAPI.getImagePreview).mockResolvedValue('data:image/png;base64,IMAGE');
    renderForm(WorkflowRemuxFields);

    fireEvent.click(screen.getByTestId('workflow-cover-art'));
    await waitFor(() => expect(window.electronAPI.getImagePreview).toHaveBeenCalledWith('/art.png'));
    await waitFor(() => expect(screen.getByTestId('workflow-cover-art-preview')).toBeInTheDocument());
    expect(screen.getByAltText('art.png')).toHaveAttribute('src', 'data:image/png;base64,IMAGE');
    expect(screen.getByTestId('workflow-remove-cover-art')).toHaveClass('MuiIconButton-root');
    expect(screen.getByTestId('workflow-remove-cover-art')).toHaveAttribute('aria-label', 'remux.removeThumbnail');
  });

  it('gives each add-track button its own full-width row, like the Remux page', () => {
    renderForm(WorkflowRemuxFields);

    const sections = [
      ['workflow-subtitles-field', 'workflow-add-subtitle'],
      ['workflow-audio-tracks-field', 'workflow-add-audio'],
    ] as const;

    for (const [sectionId, buttonId] of sections) {
      const section = screen.getByTestId(sectionId);
      const button = screen.getByTestId(buttonId);
      expect(section).toHaveStyle('grid-column: 1/-1');
      expect(button.parentElement).toBe(section);
      expect(button.previousElementSibling?.tagName).toBe('LABEL');
      expect(button.className).not.toContain('MuiButton-fullWidth');
      expect(button).toHaveStyle('white-space: nowrap');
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

  it('splits the channels of a demux source stream from the streams table', async () => {
    setSourcePath('/in.mkv');
    vi.mocked(window.electronAPI.getMediaInfo).mockResolvedValue({
      file: '/in.mkv',
      format: 'matroska',
      size: 0,
      duration: 0,
      bitrate: '',
      streams: [
        { index: 0, type: 'video', codec: 'h264' },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
      ],
    });
    const update = renderForm(WorkflowDemuxFields);

    await waitFor(() => expect(screen.getAllByTestId('workflow-stream-row')).toHaveLength(2));
    expect(screen.getByText('demux.splitChannels')).toBeTruthy();
    expect(screen.queryByTestId('workflow-split-0:v:0')).toBeNull();

    fireEvent.click(screen.getByTestId('workflow-split-0:a:0'));
    expect(update).toHaveBeenCalledWith('demuxSplitChannels', ['0:a:0']);
    expect(update).toHaveBeenCalledWith('audioFilters', ['pan=mono|c0=c0']);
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
