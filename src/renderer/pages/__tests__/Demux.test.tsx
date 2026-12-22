import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act, within } from '@testing-library/react';
import Demux from '../Demux';
import { useErrorStore } from '../../stores/errorStore';
import { useToastStore } from '../../stores/toastStore';
import { useDemuxStore } from '../../stores/demuxStore';
import { useConvertLayoutStore } from '../../stores/convertLayoutStore';
import { clearPreviewCache } from '../../utils/preview-cache';

const selectFileMock = vi.mocked(window.electronAPI.selectFile);
const selectDirectoryMock = vi.mocked(window.electronAPI.selectDirectory);
const convertFileMock = vi.mocked(window.electronAPI.convertFile);
const getMediaInfoMock = vi.mocked(window.electronAPI.getMediaInfo);
const getVideoPreviewMock = vi.mocked(window.electronAPI.getVideoPreview);
const pauseConversionMock = vi.mocked(window.electronAPI.pauseConversion);
const resumeConversionMock = vi.mocked(window.electronAPI.resumeConversion);
const cancelConversionMock = vi.mocked(window.electronAPI.cancelConversion);
const revealFileMock = vi.mocked(window.electronAPI.revealFile);
const muxQueueAddMock = vi.mocked(window.electronAPI.muxQueueAdd);
const progressHandlers = vi.mocked(window.electronAPI.onConversionProgress).mock.calls.map((c) => c[0]);

function resetStore(): void {
  useDemuxStore.setState({
    input: '',
    streams: [],
    selectedIndices: [],
    splitIndices: [],
    outputDir: '',
    outputToFolder: false,
    folderName: '',
    targets: [],
    warnings: [],
    media: {},
    isConverting: false,
    isPaused: false,
    progress: null,
    current: null,
  });
  useErrorStore.setState({ currentError: null, errorHistory: [] });
  useToastStore.setState({ toasts: [] });
}

function renderPage() {
  return render(<Demux />);
}

describe('Demux', () => {
  beforeEach(() => {
    resetStore();
    clearPreviewCache();
    selectFileMock.mockReset();
    selectDirectoryMock.mockReset();
    convertFileMock.mockReset();
    getMediaInfoMock.mockReset();
    getVideoPreviewMock.mockReset();
    getVideoPreviewMock.mockResolvedValue(null);
    pauseConversionMock.mockReset();
    resumeConversionMock.mockReset();
    cancelConversionMock.mockReset();
    revealFileMock.mockReset();
    muxQueueAddMock.mockReset();
  });

  it('previews a still frame of the selected video', async () => {
    getVideoPreviewMock.mockResolvedValue('data:image/png;base64,PREVIEW');
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    const preview = within(screen.getByTestId('demux-video'));
    expect(await preview.findByRole('img')).toHaveAttribute('src', 'data:image/png;base64,PREVIEW');
  });

  it('renders the title and input picker when idle', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'demux.title' })).toBeInTheDocument();
    expect(screen.getByText('demux.videoFile')).toBeInTheDocument();
    expect(screen.getByText('demux.dropLabel')).toBeInTheDocument();
  });

  it('resets the workspace layout from the page header', () => {
    useConvertLayoutStore.getState().setPanelWidths({ form: 45, preview: 55 });
    useConvertLayoutStore.getState().reorderPanels('preview', 'form');
    renderPage();
    fireEvent.click(screen.getByTestId('demux-reset-layout'));
    expect(useConvertLayoutStore.getState().widths).toEqual({ form: 64, preview: 36 });
    expect(useConvertLayoutStore.getState().order).toEqual(['form', 'preview']);
  });

  it('toggles the side-by-side preview panel after a video is selected', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    renderPage();
    expect(screen.queryByText('convert.preview')).not.toBeInTheDocument();
    await act(async () => {
      useDemuxStore.setState({ input: '/in/video.mkv' });
    });
    expect(screen.getByText('convert.preview')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('convert.closePreview'));
    expect(screen.queryByText('convert.preview')).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByText('convert.showPreview'));
    });
    expect(screen.getByText('convert.preview')).toBeInTheDocument();
  });

  it('selects a video and lists streams grouped by kind with suggested outputs', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2, language: 'eng' },
        { index: 2, type: 'subtitle', codec: 'subrip', language: 'eng' },
      ],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalledWith('/in/video.mkv', 'FFMPEG'));

    expect(useDemuxStore.getState().selectedIndices).toEqual([0, 1, 2]);
    expect(screen.getAllByTestId('demux-stream-row')).toHaveLength(3);
    expect(screen.getByTestId('demux-stream-group-video')).toBeInTheDocument();
    expect(screen.getByTestId('demux-stream-group-audio')).toBeInTheDocument();
    expect(screen.getByTestId('demux-stream-group-subtitle')).toBeInTheDocument();
    expect(useDemuxStore.getState().outputDir).toBe('/in');

    const targets = useDemuxStore.getState().targets;
    expect(targets.map((t) => t.output)).toEqual(['/in/video.video.mp4', '/in/video.audio_0.m4a', '/in/video.subtitle_0.srt']);
    expect(screen.getByTestId('demux-output-0')).toHaveTextContent('video.video.mp4');
    expect(screen.getByTestId('demux-output-1')).toHaveTextContent('video.audio_0.m4a');
  });

  it('keeps every stream table inside a scrollable container', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2, language: 'eng' },
      ],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    for (const kind of ['video', 'audio']) {
      const group = screen.getByTestId(`demux-stream-group-${kind}`);
      const table = within(group).getByRole('table');
      expect(table.parentElement?.className).toContain('MuiTableContainer-root');
    }
  });

  it('shows a dash when the stream language is undetermined', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'audio', codec: 'aac', channels: 2, language: 'und' }],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    const audioGroup = within(screen.getByTestId('demux-stream-group-audio'));
    expect(audioGroup.getByText('—')).toBeInTheDocument();
  });

  it('splits an audio stream into per-channel outputs when requested', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
      ],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    const audioGroup = within(screen.getByTestId('demux-stream-group-audio'));
    fireEvent.click(audioGroup.getAllByRole('checkbox')[1]);
    expect(useDemuxStore.getState().splitIndices).toEqual([1]);

    const audioTargets = useDemuxStore.getState().targets.filter((t) => t.index === 1);
    expect(audioTargets).toHaveLength(2);
    expect(audioTargets[0]).toMatchObject({
      copy: false,
      codec: 'flac',
      audioFilters: ['pan=mono|c0=c0'],
      output: '/in/video.audio_0_ch1.flac',
    });
    expect(audioTargets[1]).toMatchObject({ audioFilters: ['pan=mono|c0=c1'] });
    const outputs = screen.getAllByTestId('demux-output-1');
    expect(outputs).toHaveLength(2);
    expect(outputs[0]).toHaveTextContent('video.audio_0_ch1.flac');
  });

  it('keeps a stream selected state in sync when removing it', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
      ],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[1]);
    expect(useDemuxStore.getState().selectedIndices).toEqual([0]);
    expect(useDemuxStore.getState().targets).toHaveLength(1);
  });

  it('switches video/audio/subtitle conversion targets and regenerates the plan', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
        { index: 2, type: 'subtitle', codec: 'subrip' },
      ],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    let target = screen.getAllByRole('combobox')[0];
    fireEvent.mouseDown(target);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === '.mkv') as Element);
    await waitFor(() => expect(useDemuxStore.getState().media.videoContainer).toBe('mkv'));
    expect(useDemuxStore.getState().targets[0]).toMatchObject({ copy: false, codec: 'libx264', output: '/in/video.video.mkv' });

    target = screen.getAllByRole('combobox')[1];
    fireEvent.mouseDown(target);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === 'mp3') as Element);
    await waitFor(() => expect(useDemuxStore.getState().media.audioCodec).toBe('mp3'));
    expect(useDemuxStore.getState().targets[1]).toMatchObject({ copy: false, codec: 'mp3', output: '/in/video.audio_0.mp3' });

    const subtitle = screen.getAllByRole('combobox')[2];
    fireEvent.mouseDown(subtitle);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === 'ass') as Element);
    await waitFor(() => expect(useDemuxStore.getState().media.subtitleCodec).toBe('ass'));
    expect(useDemuxStore.getState().targets[2]).toMatchObject({ copy: false, codec: 'ass', output: '/in/video.subtitle_0.ass' });

    // Selecting copy for every kind falls back to lossless extraction.
    fireEvent.mouseDown(screen.getAllByRole('combobox')[0]);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === 'demux.copyOption') as Element);
    fireEvent.mouseDown(screen.getAllByRole('combobox')[1]);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === 'demux.copyOption') as Element);
    fireEvent.mouseDown(screen.getAllByRole('combobox')[2]);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === 'demux.copyOption') as Element);
    await waitFor(() => expect(useDemuxStore.getState().targets.every((t) => t.copy)).toBe(true));
  });

  it('sets the output directory via the browse button', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    selectDirectoryMock.mockResolvedValue('/out');
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'convert.browse' }));
    await waitFor(() => expect(selectDirectoryMock).toHaveBeenCalledOnce());
    await waitFor(() => expect(useDemuxStore.getState().outputDir).toBe('/out'));
    expect(useDemuxStore.getState().targets[0].output).toBe('/out/video.video.mp4');
  });

  it('sets the output directory by typing in the path field', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    useDemuxStore.setState({ input: '/in/video.mkv' });
    await act(async () => {
      renderPage();
    });
    fireEvent.change(screen.getByPlaceholderText('demux.outputDirPlaceholder'), { target: { value: '/typed' } });
    expect(useDemuxStore.getState().outputDir).toBe('/typed');
  });

  it('collects the extracted files in a new folder named after the source file', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    expect(screen.queryByTestId('demux-folder-name')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('demux-output-folder-toggle'));

    const folderInput = screen.getByTestId('demux-folder-name').querySelector('input') as HTMLInputElement;
    expect(folderInput).toHaveValue('video');
    expect(useDemuxStore.getState().targets[0].output).toBe('/in/video/video.video.mp4');

    fireEvent.change(folderInput, { target: { value: 'my:folder' } });
    expect(useDemuxStore.getState().folderName).toBe('my:folder');
    expect(useDemuxStore.getState().targets[0].output).toBe('/in/my-folder/video.video.mp4');
  });

  it('does not enqueue twice when the add button is double-clicked', async () => {
    let resolveAdd: (value: string) => void = () => {};
    muxQueueAddMock.mockReturnValue(new Promise<string>((resolve) => (resolveAdd = resolve)));
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    const addToQueue = screen.getByTestId('demux-add-to-queue');
    fireEvent.click(addToQueue);
    await waitFor(() => expect(addToQueue).toBeDisabled());
    fireEvent.click(addToQueue);
    expect(muxQueueAddMock).toHaveBeenCalledTimes(1);

    resolveAdd('mux-1');
    // The queued job resets the form, so the button is disabled again because
    // there is no input left to queue.
    await waitFor(() => expect(addToQueue).toBeDisabled());
  });

  it('adds the selected streams to the mux queue without extracting them', async () => {
    muxQueueAddMock.mockResolvedValue('mux-1');
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
      ],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    const addToQueue = screen.getByTestId('demux-add-to-queue');
    expect(addToQueue).toBeEnabled();
    fireEvent.click(addToQueue);

    await waitFor(() => expect(muxQueueAddMock).toHaveBeenCalledOnce());
    expect(muxQueueAddMock).toHaveBeenCalledWith(expect.objectContaining({ kind: 'demux', input: '/in/video.mkv' }));
    expect(convertFileMock).not.toHaveBeenCalled();
  });

  it('demuxes every selected stream sequentially and shows the reveal action', async () => {
    convertFileMock.mockResolvedValue(undefined);
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
      ],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    fireEvent.click(screen.getByText('demux.start'));
    await waitFor(() => expect(convertFileMock).toHaveBeenCalledTimes(2));
    const successToast = useToastStore.getState().toasts.find((t) => t.type === 'success' && t.message === 'toast.demuxed');
    expect(successToast?.action?.labelKey).toBe('batchQueue.revealInFolder');
    expect(useDemuxStore.getState().isConverting).toBe(false);
  });

  it('powers the reveal action with the first extracted output', async () => {
    convertFileMock.mockResolvedValue(undefined);
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
      ],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    fireEvent.click(screen.getByText('demux.start'));
    await waitFor(() => expect(convertFileMock).toHaveBeenCalledTimes(2));
    const toast = useToastStore.getState().toasts.find((t) => t.action);
    act(() => toast?.action?.onClick());
    await waitFor(() => expect(revealFileMock).toHaveBeenCalledWith('/in/video.video.mp4'));
  });

  it('shows per-stream progress label while demuxing', async () => {
    convertFileMock.mockReturnValue(new Promise(() => {}));
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'audio', codec: 'aac', channels: 2 },
      ],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    fireEvent.click(screen.getByText('demux.start'));
    await waitFor(() => expect(convertFileMock).toHaveBeenCalledTimes(1));
    act(() => {
      for (const handler of progressHandlers) {
        handler?.({
          input: '/in/video.mkv',
          output: '/in/video.video.mp4',
          progress: { percent: 10, time: '00:00:01', fps: 24, speed: '1x', eta: '5', bitrate: '100k' },
        });
      }
    });
    await waitFor(() => expect(screen.getByTestId('demux-current')).toBeInTheDocument());
    expect(useDemuxStore.getState().current).toBe('video:0');
  });

  it('pauses and resumes the demux', async () => {
    convertFileMock.mockReturnValue(new Promise(() => {}));
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    fireEvent.click(screen.getByText('demux.start'));
    await waitFor(() => expect(screen.getByText('demux.pause')).toBeInTheDocument());
    fireEvent.click(screen.getByText('demux.pause'));
    await waitFor(() => expect(pauseConversionMock).toHaveBeenCalledOnce());
    expect(screen.getByText('demux.resume')).toBeInTheDocument();
    fireEvent.click(screen.getByText('demux.resume'));
    await waitFor(() => expect(resumeConversionMock).toHaveBeenCalledOnce());
    expect(screen.getByText('demux.pause')).toBeInTheDocument();
  });

  it('asks for confirmation and cancels the demux', async () => {
    convertFileMock.mockReturnValue(new Promise(() => {}));
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    fireEvent.click(screen.getByText('demux.start'));
    await waitFor(() => expect(screen.getByText('demux.cancel')).toBeInTheDocument());
    fireEvent.click(screen.getByText('demux.cancel'));
    expect(screen.getByText('demux.cancelMessage')).toBeInTheDocument();
    fireEvent.click(screen.getByText('demux.yes'));
    await waitFor(() => expect(cancelConversionMock).toHaveBeenCalledOnce());
    expect(useDemuxStore.getState().isConverting).toBe(false);
  });

  it('does not cancel when the confirmation is dismissed', async () => {
    convertFileMock.mockReturnValue(new Promise(() => {}));
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    fireEvent.click(screen.getByText('demux.start'));
    await waitFor(() => expect(screen.getByText('demux.cancel')).toBeInTheDocument());
    fireEvent.click(screen.getByText('demux.cancel'));
    fireEvent.click(screen.getByTestId('confirm-cancel'));
    expect(cancelConversionMock).not.toHaveBeenCalled();
    expect(screen.getByText('demux.demuxing')).toBeInTheDocument();
  });

  it('demuxes with Ctrl+Enter', async () => {
    convertFileMock.mockResolvedValue(undefined);
    renderPage();
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    fireEvent.keyDown(window, { code: 'Enter', key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(convertFileMock).toHaveBeenCalledTimes(1));
  });

  it('shows a warning and keeps bitmap subtitles as .mks copy when srt is requested', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'subtitle', codec: 'subrip' },
        { index: 2, type: 'subtitle', codec: 'hdmv_pgs_subtitle' },
      ],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    expect(screen.queryByTestId('demux-warnings')).not.toBeInTheDocument();

    const subtitle = screen.getAllByRole('combobox')[2];
    fireEvent.mouseDown(subtitle);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === 'srt') as Element);
    await waitFor(() => expect(useDemuxStore.getState().media.subtitleCodec).toBe('srt'));

    const bitmap = useDemuxStore.getState().targets.find((t) => t.index === 2);
    expect(bitmap).toMatchObject({ copy: true, output: '/in/video.subtitle_1.mks' });
    expect(useDemuxStore.getState().warnings).toHaveLength(1);
    expect(screen.getByTestId('demux-warnings')).toBeInTheDocument();
    expect(screen.getAllByTestId('demux-warning')).toHaveLength(1);

    fireEvent.mouseDown(screen.getAllByRole('combobox')[2]);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === 'demux.copyOption') as Element);
    await waitFor(() => expect(useDemuxStore.getState().warnings).toEqual([]));
    expect(screen.queryByTestId('demux-warnings')).not.toBeInTheDocument();
  });

  it('preserves native text-subtitle extensions in the output names', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 },
        { index: 1, type: 'subtitle', codec: 'ass' },
        { index: 2, type: 'subtitle', codec: 'webvtt' },
      ],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());
    const targets = useDemuxStore.getState().targets;
    expect(targets[1]).toMatchObject({ copy: true, output: '/in/video.subtitle_0.ass' });
    expect(targets[2]).toMatchObject({ copy: true, output: '/in/video.subtitle_1.vtt' });
    expect(screen.getByTestId('demux-output-1')).toHaveTextContent('video.subtitle_0.ass');
    expect(screen.getByTestId('demux-output-2')).toHaveTextContent('video.subtitle_1.vtt');
  });

  it('hides the filters section while the video target is Copy', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    expect(useDemuxStore.getState().targets[0].copy).toBe(true);
    expect(screen.queryByText('demux.filtersTitle')).not.toBeInTheDocument();
  });

  it('shows the filters section once the video target re-encodes', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    const target = screen.getAllByRole('combobox')[0];
    fireEvent.mouseDown(target);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === '.mkv') as Element);
    await waitFor(() => expect(useDemuxStore.getState().targets[0].copy).toBe(false));

    expect(screen.getByText('demux.filtersTitle')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Add preset filter...' })).toBeInTheDocument();
  });

  it('adds a filter preset and carries it onto the re-encoding video target', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    const target = screen.getAllByRole('combobox')[0];
    fireEvent.mouseDown(target);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === '.mkv') as Element);
    await waitFor(() => expect(useDemuxStore.getState().targets[0].copy).toBe(false));

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Add preset filter...' }));
    fireEvent.click(screen.getByRole('option', { name: 'Sharpen' }));
    fireEvent.click(screen.getByTestId('filters-add-preset'));

    await waitFor(() => expect(useDemuxStore.getState().targets[0].videoFilters).toEqual(['unsharp=5:5:0.5:5:5:0']));
    expect(screen.getByTestId('filters-preview')).toHaveTextContent('-vf unsharp=5:5:0.5:5:5:0');
  });

  it('warns that filters are ignored when the video target is Copy', async () => {
    selectFileMock.mockResolvedValue('/in/video.mkv');
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mkv',
      format: 'matroska',
      size: 1024,
      duration: 60,
      bitrate: '1000k',
      streams: [{ index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080 }],
    });
    renderPage();
    fireEvent.click(screen.getByText('demux.dropLabel'));
    await waitFor(() => expect(getMediaInfoMock).toHaveBeenCalled());

    // Re-encode the video so the section appears, add a filter, then switch back
    // to Copy: the chain cannot survive a lossless copy, so it is reported.
    const target = screen.getAllByRole('combobox')[0];
    fireEvent.mouseDown(target);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === '.mkv') as Element);
    await waitFor(() => expect(useDemuxStore.getState().targets[0].copy).toBe(false));

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Add preset filter...' }));
    fireEvent.click(screen.getByRole('option', { name: 'Sharpen' }));
    fireEvent.click(screen.getByTestId('filters-add-preset'));
    await waitFor(() => expect(useDemuxStore.getState().media.videoFilters).toEqual(['unsharp=5:5:0.5:5:5:0']));

    fireEvent.mouseDown(screen.getAllByRole('combobox')[0]);
    fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === 'demux.copyOption') as Element);

    await waitFor(() => expect(useDemuxStore.getState().targets[0].copy).toBe(true));
    expect(screen.getByTestId('demux-warnings')).toHaveTextContent('demux.filtersIgnoredCopy');
    expect(screen.queryByText('demux.filtersTitle')).not.toBeInTheDocument();
  });
});
