import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import Convert from '../Convert';
import { useConversionStore } from '../../stores/conversionStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useErrorStore } from '../../stores/errorStore';
import { useToastStore } from '../../stores/toastStore';
import { useDismissedAlertsStore, DISMISSED_ALERT_KEYS } from '../../stores/dismissedAlertsStore';
import { useConvertLayoutStore } from '../../stores/convertLayoutStore';
import { assertNoAxeViolations } from '../../../test-utils/axe';
import { expectAppLog } from '../../../test-utils/crash-tripwire';

const selectFileMock = vi.mocked(window.electronAPI.selectFile);
const selectOutputMock = vi.mocked(window.electronAPI.selectOutput);
const convertFileMock = vi.mocked(window.electronAPI.convertFile);
const pauseConversionMock = vi.mocked(window.electronAPI.pauseConversion);
const resumeConversionMock = vi.mocked(window.electronAPI.resumeConversion);
const cancelConversionMock = vi.mocked(window.electronAPI.cancelConversion);
const getMediaInfoMock = vi.mocked(window.electronAPI.getMediaInfo);

function renderPage() {
  return render(<Convert />);
}

function toggleCopy(container: HTMLElement) {
  fireEvent.click(container.querySelector('input[type="checkbox"]')!);
}

describe('Convert', () => {
  it('names all encoding controls for screen readers', async () => {
    renderPage();
    // The capabilities probe resolves after mount and updates the CodecSelects,
    // so drive it inside act() or the update escapes the test's control.
    await act(async () => {});
    expect(screen.getByRole('switch', { name: 'convert.losslessCopy' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'settings.encoderType' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'convert.videoCodec' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'convert.audioCodec' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'convert.videoBitrate' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'convert.audioBitrate' })).toBeInTheDocument();
    expect(screen.getByLabelText('convert.qscale')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'convert.scale' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'convert.rotation' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'convert.flipHorizontal' })).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: 'convert.flipVertical' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Add preset filter...' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'convert.pixelFormat' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'convert.transcoderCore' })).toBeInTheDocument();
  });
  it('uses a single h1 page title with h2 sections', () => {
    renderPage();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'convert.title' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'convert.sourceFiles' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'convert.encoding' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'convert.advanced' })).toBeInTheDocument();
  });
  it('has no axe violations', async () => {
    const { container } = renderPage();
    // The profile selector's Grow entrance finishes on a timer after mount; let
    // the transition settle inside act() so it cannot update state mid-audit.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 400));
    });
    await assertNoAxeViolations(container);
  });
  beforeEach(() => {
    vi.clearAllMocks();
    useConversionStore.setState({
      inputFile: null,
      outputFile: null,
      videoCodec: 'libx264',
      audioCodec: 'aac',
      videoBitrate: '2000k',
      audioBitrate: '192k',
      qscale: 23,
      scale: '1920x1080',
      rotate: '',
      flipH: false,
      flipV: false,
      pixelFormat: 'yuv420p',
      videoFilters: [],
      copyMode: false,
      transcoder: 'FFMPEG',
      encoderType: 'auto',
      isConverting: false,
      isPaused: false,
      isDirty: false,
      progress: null,
    });
    useSettingsStore.setState({ hardwareAcceleration: true, hwaccelMode: 'auto', encoderType: 'auto' });
    useErrorStore.setState({ currentError: null, errorHistory: [] });
    useToastStore.setState({ toasts: [] });
    useDismissedAlertsStore.setState({ dismissed: [] });
    vi.mocked(window.electronAPI.getBmfStatus).mockResolvedValue({ available: true, missing: [] });
  });

  it('renders the title, fields, and start button', () => {
    renderPage();
    expect(screen.getByText('convert.title')).toBeInTheDocument();
    expect(screen.getByText('convert.inputFile')).toBeInTheDocument();
    expect(screen.getByText('convert.outputFile')).toBeInTheDocument();
    expect(screen.getByText('convert.videoCodec')).toBeInTheDocument();
    expect(screen.getByText('convert.audioCodec')).toBeInTheDocument();
    expect(screen.getByText('convert.qscale')).toBeInTheDocument();
    expect(screen.getByText('convert.scale')).toBeInTheDocument();
    expect(screen.getByText('convert.rotation')).toBeInTheDocument();
    expect(screen.getByText('convert.pixelFormat')).toBeInTheDocument();
    expect(screen.getByText('convert.transcoderCore')).toBeInTheDocument();
    expect(screen.getByText('convert.startConversion')).toBeInTheDocument();
    expect(screen.getByRole('spinbutton')).toHaveValue(23);
  });

  it('resets the panel layout from the page header', () => {
    useConvertLayoutStore.getState().setPanelWidths({ form: 45, preview: 55 });
    useConvertLayoutStore.getState().reorderPanels('preview', 'form');
    renderPage();
    expect(useConvertLayoutStore.getState().widths.form).toBe(45);
    expect(useConvertLayoutStore.getState().order).toEqual(['preview', 'form']);
    fireEvent.click(screen.getByTestId('convert-reset-layout'));
    expect(useConvertLayoutStore.getState().widths).toEqual({ form: 64, preview: 36 });
    expect(useConvertLayoutStore.getState().order).toEqual(['form', 'preview']);
  });

  it('shows the placeholder in every select whose value is empty', () => {
    useConversionStore.setState({ videoBitrate: '', audioBitrate: '', scale: '', rotate: '' });
    renderPage();
    expect(screen.getByRole('combobox', { name: 'convert.videoBitrate' })).toHaveTextContent('status.auto');
    expect(screen.getByRole('combobox', { name: 'convert.audioBitrate' })).toHaveTextContent('status.auto');
    expect(screen.getByRole('combobox', { name: 'convert.scale' })).toHaveTextContent('status.none');
    expect(screen.getByRole('combobox', { name: 'convert.rotation' })).toHaveTextContent('status.none');
  });

  it('shows the selected option once a value is chosen', () => {
    useConversionStore.setState({ videoBitrate: '4000k', scale: '1280x720', rotate: '90' });
    renderPage();
    expect(screen.getByRole('combobox', { name: 'convert.videoBitrate' })).toHaveTextContent('4000k');
    expect(screen.getByRole('combobox', { name: 'convert.scale' })).toHaveTextContent('1280x720');
    expect(screen.getByRole('combobox', { name: 'convert.rotation' })).toHaveTextContent('convert.rotationDegrees');
  });

  it('selects an input file and renders the media player', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    renderPage();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    expect(screen.getByTestId('convert-input-file')).toHaveTextContent('video.mp4');
    expect(useConversionStore.getState().isDirty).toBe(true);
  });

  it('toggles the preview panel with the close and show buttons', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    renderPage();
    expect(screen.queryByText('convert.preview')).not.toBeInTheDocument();
    // The file-open round trip resolves into a store update (and a preview
    // media fetch) after the click, so drive the click inside act() to keep
    // those updates under the test's control.
    await act(async () => {
      fireEvent.click(screen.getByTestId('file-drop-zone'));
    });
    expect(screen.getByText('convert.preview')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('convert.closePreview'));
    expect(screen.queryByText('convert.preview')).not.toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByText('convert.showPreview'));
    });
    expect(screen.getByText('convert.preview')).toBeInTheDocument();
  });

  it('hides the stream details behind the view more toggle in the preview', async () => {
    getMediaInfoMock.mockResolvedValue({
      file: '/in/video.mp4',
      format: 'mp4',
      size: 1048576,
      duration: 65,
      bitrate: '1024k',
      streams: [
        { index: 0, type: 'video', codec: 'h264', width: 1920, height: 1080, pixelFormat: 'yuv420p', frameRate: '30', bitrate: '900k' },
        { index: 1, type: 'audio', codec: 'aac', sampleRate: 48000, channels: 2, bitrate: '128k' },
      ],
    });
    selectFileMock.mockResolvedValue('/in/video.mp4');
    renderPage();
    // The file-open round trip resolves into the store (and a preview media
    // fetch) after the click, so drive the click inside act() to keep those
    // updates under the test's control. Without it the 1-second findBy window
    // races machine load and flakes ~once per full run.
    await act(async () => {
      fireEvent.click(screen.getByTestId('file-drop-zone'));
    });
    expect(await screen.findByTestId('convert-toggle-streams')).toBeInTheDocument();
    expect(screen.queryByText('mediaInfo.streams')).not.toBeInTheDocument();
    const toggle = screen.getByTestId('convert-toggle-streams');
    expect(toggle).toHaveTextContent('convert.viewMore');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(screen.getByText('mediaInfo.streams')).toBeInTheDocument();
    expect(screen.getByTestId('stream-count-chip')).toHaveTextContent('2');
    const toggleExpanded = screen.getByTestId('convert-toggle-streams');
    expect(toggleExpanded).toHaveTextContent('convert.viewLess');
    expect(toggleExpanded).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggleExpanded);
    // The close animation is a real ~300ms MUI Collapse timer before the
    // unmountOnExit child is removed; give it a bounded real-timer window so a
    // loaded worker cannot starve the 1-second default.
    await waitFor(() => expect(screen.queryByText('mediaInfo.streams')).not.toBeInTheDocument(), {
      timeout: 5000,
    });
  });

  it('selects an output file via save as', async () => {
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    renderPage();
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    expect(screen.getByPlaceholderText('convert.noOutput')).toHaveValue('/out/video.mkv');
  });

  it('starts a conversion with the selected codecs and bitrates', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    convertFileMock.mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.startConversion'));
    await waitFor(() => expect(convertFileMock).toHaveBeenCalledOnce());
    expect(convertFileMock).toHaveBeenCalledWith(
      '/in/video.mp4',
      '/out/video.mkv',
      {
        videoCodec: 'libx264',
        audioCodec: 'aac',
        videoBitrate: '2000k',
        audioBitrate: '192k',
        qscale: 23,
        scale: '1920x1080',
        pixelFormat: 'yuv420p',
        copy: false,
        hardwareAcceleration: true,
        hwaccelMode: 'auto',
      },
      'FFMPEG',
    );
    expect(useToastStore.getState().toasts.some((t) => t.type === 'success' && t.message === 'toast.conversionComplete')).toBe(true);
    expect(screen.queryByText('100.0%')).not.toBeInTheDocument();
  });

  it('hides the codec fields and passes copy mode when lossless copy is enabled', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    convertFileMock.mockResolvedValue(undefined);
    const { container } = renderPage();
    expect(screen.getByText('convert.videoCodec')).toBeInTheDocument();
    toggleCopy(container);
    expect(screen.queryByText('convert.videoCodec')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.startConversion'));
    await waitFor(() => expect(convertFileMock).toHaveBeenCalledOnce());
    expect(convertFileMock).toHaveBeenCalledWith(
      '/in/video.mp4',
      '/out/video.mkv',
      {
        videoCodec: undefined,
        audioCodec: undefined,
        videoBitrate: '2000k',
        audioBitrate: '192k',
        qscale: 23,
        scale: '1920x1080',
        pixelFormat: 'yuv420p',
        copy: true,
        hardwareAcceleration: true,
        hwaccelMode: 'auto',
      },
      'FFMPEG',
    );
  });

  it('passes rotation and mirror options to the conversion', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    convertFileMock.mockResolvedValue(undefined);
    renderPage();
    fireEvent.change(screen.getByTestId('convert-rotation').querySelector('input')!, { target: { value: '90' } });
    fireEvent.click(screen.getByTestId('convert-flip-h').querySelector('input')!);
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.startConversion'));
    await waitFor(() => expect(convertFileMock).toHaveBeenCalledOnce());
    expect(convertFileMock).toHaveBeenCalledWith(
      '/in/video.mp4',
      '/out/video.mkv',
      expect.objectContaining({ rotate: '90', flipH: true, flipV: undefined }),
      'FFMPEG',
    );
  });

  it('keeps rotation available and disables mirroring in lossless copy mode', () => {
    const { container } = renderPage();
    expect(screen.getByTestId('convert-rotation')).toBeInTheDocument();
    toggleCopy(container);
    expect(screen.getByTestId('convert-rotation')).toBeInTheDocument();
    expect(screen.getByTestId('convert-flip-h').querySelector('input')).toBeDisabled();
    expect(screen.getByTestId('convert-flip-v').querySelector('input')).toBeDisabled();
  });

  it('notes lossless metadata rotation in copy mode for supported containers', () => {
    useConversionStore.setState({ outputFile: '/out/video.mp4', outputUserSet: true, rotate: '90' });
    const { container } = renderPage();
    toggleCopy(container);
    expect(screen.getByText('convert.rotateCopyMetadataNote')).toBeInTheDocument();
    expect(screen.queryByText('convert.rotateCopyUnsupported')).not.toBeInTheDocument();
  });

  it('warns and offers to leave copy mode for unsupported rotation containers', () => {
    useConversionStore.setState({ outputFile: '/out/video.webm', outputUserSet: true, rotate: '90' });
    const { container } = renderPage();
    toggleCopy(container);
    expect(screen.getByText('convert.rotateCopyUnsupported')).toBeInTheDocument();
    fireEvent.click(screen.getByText('convert.rotateTurnOffCopy'));
    expect(useConversionStore.getState().copyMode).toBe(false);
  });

  it('shows a qscale validation error and refuses to start', async () => {
    expectAppLog('warn', 'renderer/pages/Convert');

    selectFileMock.mockResolvedValue('/in/video.mp4');
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    renderPage();
    const qscale = screen.getByRole('spinbutton');
    fireEvent.change(qscale, { target: { value: '999' } });
    fireEvent.blur(qscale);
    expect(screen.getByText('validation.qscaleRange')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.startConversion'));
    expect(convertFileMock).not.toHaveBeenCalled();
  });

  it('pauses, resumes, and cancels an in-flight conversion', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    convertFileMock.mockReturnValue(new Promise(() => {}));
    pauseConversionMock.mockResolvedValue(undefined);
    resumeConversionMock.mockResolvedValue(undefined);
    cancelConversionMock.mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.startConversion'));
    await waitFor(() => expect(screen.getByText('convert.pause')).toBeInTheDocument());
    fireEvent.click(screen.getByText('convert.pause'));
    await waitFor(() => expect(screen.getByText('convert.resume')).toBeInTheDocument());
    expect(pauseConversionMock).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText('convert.resume'));
    await waitFor(() => expect(screen.getByText('convert.pause')).toBeInTheDocument());
    expect(resumeConversionMock).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText('convert.cancel'));
    expect(screen.getByText('convert.cancelTitle')).toBeInTheDocument();
    fireEvent.click(screen.getByText('convert.yes'));
    await waitFor(() => expect(cancelConversionMock).toHaveBeenCalledOnce());
    expect(useConversionStore.getState().isConverting).toBe(false);
  }, 20000);

  it('resets the form when the job cancel confirmation is accepted', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    renderPage();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.cancelJob'));
    expect(screen.getByText('convert.jobCancelTitle')).toBeInTheDocument();
    fireEvent.click(screen.getByText('convert.yes'));
    expect(useConversionStore.getState().inputFile).toBeNull();
    expect(useConversionStore.getState().isDirty).toBe(false);
  });

  it('shows an error when the conversion fails', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    convertFileMock.mockRejectedValue(new Error('encode failed'));
    renderPage();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.startConversion'));
    await waitFor(() => expect(useErrorStore.getState().currentError).not.toBeNull());
    expect(useErrorStore.getState().currentError?.detail).toBe('encode failed');
  });

  it('shows the encoder type dropdown when hardware acceleration is enabled', () => {
    renderPage();
    expect(screen.getByText('settings.encoderType')).toBeInTheDocument();
  });

  it('hides the encoder type dropdown when hardware acceleration is disabled', () => {
    useSettingsStore.setState({ hardwareAcceleration: false });
    renderPage();
    expect(screen.queryByText('settings.encoderType')).not.toBeInTheDocument();
  });

  it('applies the global encoder type to the video codec list', async () => {
    useSettingsStore.setState({ encoderType: 'software' });
    renderPage();
    fireEvent.mouseDown(screen.getAllByRole('combobox')[2]);
    expect(await screen.findByRole('option', { name: 'H.264 (libx264)' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'H.264 (NVENC)' })).not.toBeInTheDocument();
  });

  it('lets the per-conversion encoder type override the global default', async () => {
    useSettingsStore.setState({ encoderType: 'software' });
    useConversionStore.setState({ encoderType: 'hardware' });
    renderPage();
    fireEvent.mouseDown(screen.getAllByRole('combobox')[2]);
    expect(await screen.findByRole('option', { name: 'H.264 (NVENC)' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'H.264 (libx264)' })).not.toBeInTheDocument();
  });

  it('does not filter the codec list when hardware acceleration is disabled', async () => {
    useSettingsStore.setState({ hardwareAcceleration: false, encoderType: 'software' });
    renderPage();
    fireEvent.mouseDown(screen.getAllByRole('combobox')[1]);
    expect(await screen.findByRole('option', { name: 'H.264 (libx264)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'H.264 (NVENC)' })).toBeInTheDocument();
  });

  it('selecting an encoder type updates the per-conversion override', () => {
    renderPage();
    fireEvent.mouseDown(screen.getAllByRole('combobox')[1]);
    fireEvent.click(screen.getByRole('option', { name: 'settings.encoderTypeHardware' }));
    expect(useConversionStore.getState().encoderType).toBe('hardware');
  });

  it('shows an info tooltip explaining the encoder type dropdown', async () => {
    renderPage();
    fireEvent.mouseEnter(screen.getAllByTestId('info-tooltip')[4]);
    expect(await screen.findByRole('tooltip')).toHaveTextContent('convert.encoderTypeHint');
  });

  it('shows an info tooltip explaining every form field', async () => {
    renderPage();
    const triggers = screen.getAllByTestId('info-tooltip');
    const expected = new Set([
      'convert.inputFileHint',
      'convert.outputFileHint',
      'profiles.tooltip',
      'convert.losslessCopyHint',
      'convert.encoderTypeHint',
      'convert.videoCodecHint',
      'convert.audioCodecHint',
      'convert.videoBitrateHint',
      'convert.audioBitrateHint',
      'convert.qscaleHint',
      'convert.scaleHint',
      'convert.rotationHint',
      'convert.mirrorHint',
      'convert.pixelFormatHint',
      'convert.filtersHint',
      'convert.transcoderCoreHint',
    ]);
    const seen = new Set<string>();
    for (let i = 0; i < triggers.length; i += 1) {
      fireEvent.mouseEnter(triggers[i]);
      const tooltip = await screen.findByRole('tooltip');
      seen.add(tooltip.textContent as string);
      fireEvent.mouseLeave(triggers[i]);
      await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    }
    expect(seen).toEqual(expected);
  }, 20000);

  it('does not show the encoder type info tooltip when hardware acceleration is disabled', () => {
    useSettingsStore.setState({ hardwareAcceleration: false });
    renderPage();
    expect(screen.getAllByTestId('info-tooltip')).toHaveLength(15);
  });

  it('shows a hardware acceleration alert above the encoder type field', () => {
    renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent('convert.hardwareAccelAlert');
  });

  it('does not show the hardware acceleration alert when hardware acceleration is disabled', () => {
    useSettingsStore.setState({ hardwareAcceleration: false });
    renderPage();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('dismisses the hardware acceleration alert via its close button', () => {
    renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent('convert.hardwareAccelAlert');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the hardware acceleration alert hidden when dismissed on another page', () => {
    useDismissedAlertsStore.setState({ dismissed: [DISMISSED_ALERT_KEYS.HARDWARE_ACCEL] });
    renderPage();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not show the hardware acceleration alert in lossless copy mode', () => {
    useConversionStore.setState({ copyMode: true });
    renderPage();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('starts a conversion with Ctrl+Enter', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    selectOutputMock.mockResolvedValue('/out/video.mkv');
    convertFileMock.mockResolvedValue(undefined);
    renderPage();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByText('convert.saveAs'));
    await waitFor(() => expect(selectOutputMock).toHaveBeenCalledOnce());
    fireEvent.keyDown(window, { code: 'Enter', key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(convertFileMock).toHaveBeenCalledOnce());
  });

  it('does not start a conversion with Ctrl+Enter while no input is selected', () => {
    renderPage();
    fireEvent.keyDown(window, { code: 'Enter', key: 'Enter', ctrlKey: true });
    expect(convertFileMock).not.toHaveBeenCalled();
  });

  it('toggles lossless copy with L', async () => {
    selectFileMock.mockResolvedValue('/in/video.mp4');
    renderPage();
    fireEvent.click(screen.getByTestId('file-drop-zone'));
    await waitFor(() => expect(selectFileMock).toHaveBeenCalledOnce());
    expect(screen.getByRole('switch', { name: 'convert.losslessCopy' })).not.toBeChecked();
    fireEvent.keyDown(window, { code: 'KeyL', key: 'l' });
    expect(screen.getByRole('switch', { name: 'convert.losslessCopy' })).toBeChecked();
  });

  it('disables the filters section and shows the disabled note in lossless copy mode', () => {
    useConversionStore.setState({ copyMode: true });
    renderPage();
    expect(screen.getByTestId('filters-disabled-note')).toHaveTextContent('convert.filtersDisabledNote');
    expect(screen.getByRole('combobox', { name: 'Add preset filter...' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows the filters copy warning and can turn off lossless copy', () => {
    useConversionStore.setState({ copyMode: true, videoFilters: ['fps=30'] });
    renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent('convert.filtersCopyWarning');
    fireEvent.click(screen.getByRole('button', { name: 'convert.filtersTurnOffCopy' }));
    expect(useConversionStore.getState().copyMode).toBe(false);
  });

  it('adds a filter preset and shows the -vf chain preview', () => {
    renderPage();
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Add preset filter...' }));
    fireEvent.click(screen.getByRole('option', { name: 'Sharpen' }));
    fireEvent.click(screen.getByTestId('filters-add-preset'));
    expect(useConversionStore.getState().videoFilters).toEqual(['unsharp=5:5:0.5:5:5:0']);
    expect(screen.getByTestId('filters-preview')).toHaveTextContent('-vf unsharp=5:5:0.5:5:5:0');
  });

  it('checks BMF on PATH when it is selected and blocks Start when the tools are missing', async () => {
    const getBmfStatusMock = vi.mocked(window.electronAPI.getBmfStatus);
    getBmfStatusMock.mockResolvedValue({ available: false, missing: ['bmf_ffmpeg', 'bmf_ffprobe'] });
    renderPage();
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'convert.transcoderCore' }));
    fireEvent.click(screen.getByRole('option', { name: /BMF/ }));

    expect(await screen.findByTestId('convert-bmf-missing')).toHaveTextContent('convert.transcoderBmfNotFound');
    expect(getBmfStatusMock).toHaveBeenCalled();
    expect(useConversionStore.getState().transcoder).toBe('BMF');
  });

  it('keeps BMF conversion available when the PATH check rejects', async () => {
    vi.mocked(window.electronAPI.getBmfStatus).mockRejectedValue(new Error('ipc down'));
    renderPage();
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'convert.transcoderCore' }));
    fireEvent.click(screen.getByRole('option', { name: /BMF/ }));

    await waitFor(() => expect(window.electronAPI.getBmfStatus).toHaveBeenCalled());
    expect(screen.getByTestId('convert-bmf-notice')).toBeInTheDocument();
    expect(screen.queryByTestId('convert-bmf-missing')).toBeNull();
  });

  it('applies the suggested extension from the compatibility warning', async () => {
    useConversionStore.setState({ inputFile: '/in/video.mp4', outputFile: '/in/video.webm', outputUserSet: true });
    renderPage();
    const outputInput = screen.getByPlaceholderText('convert.noOutput');
    await waitFor(() => expect(outputInput).toHaveValue('/in/video.webm'));
    const button = await screen.findByRole('button', { name: 'convert.applySuggestedExt' });
    fireEvent.click(button);
    await waitFor(() => expect(outputInput).toHaveValue('/in/video.mp4'));
  });

  it('stores an audio bitrate selection', async () => {
    renderPage();
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'convert.audioBitrate' }));
    fireEvent.click(screen.getByRole('option', { name: '192k' }));
    expect(useConversionStore.getState().audioBitrate).toBe('192k');
  });

  it('stores codec, bitrate, scale and mirror changes', async () => {
    renderPage();
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'convert.videoCodec' }));
    fireEvent.click(screen.getByRole('option', { name: 'H.265/HEVC (libx265)' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'convert.audioCodec' }));
    fireEvent.click(screen.getByRole('option', { name: 'MP3 (LAME)' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'convert.videoBitrate' }));
    fireEvent.click(screen.getByRole('option', { name: '4000k' }));
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'convert.scale' }));
    fireEvent.click(screen.getByRole('option', { name: '1280x720' }));
    fireEvent.click(screen.getByTestId('convert-flip-v').querySelector('input')!);

    const state = useConversionStore.getState();
    expect(state.videoCodec).toBe('libx265');
    expect(state.audioCodec).toBe('libmp3lame');
    expect(state.videoBitrate).toBe('4000k');
    expect(state.scale).toBe('1280x720');
    expect(state.flipV).toBe(true);
  });
});
