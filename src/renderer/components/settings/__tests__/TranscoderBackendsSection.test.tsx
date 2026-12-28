import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ColorModeProvider } from '../../../ColorModeContext';
import TranscoderBackendsSection from '../TranscoderBackendsSection';
import type { TranscoderBackendStatus } from '../../../../shared/types';

/**
 * Builds a backend status entry for the renderer tests.
 * @param {TranscoderBackendStatus['type']} type - Backend identifier.
 * @param {boolean} available - Whether the backend is usable.
 * @returns {TranscoderBackendStatus} The status entry.
 */
function status(type: TranscoderBackendStatus['type'], available: boolean): TranscoderBackendStatus {
  return {
    type,
    available,
    missing: available ? [] : ['ffprobe'],
    binaries: [
      { command: 'ffmpeg', path: available ? '/app/ffmpeg' : null, source: available ? 'bundled' : 'missing' },
      { command: 'ffprobe', path: available ? '/app/ffprobe' : null, source: available ? 'bundled' : 'missing' },
    ],
  };
}

/**
 * Renders the section inside the color-mode provider the app uses.
 * @returns {ReturnType<typeof render>} The render result.
 */
function renderSection() {
  return render(
    <ColorModeProvider>
      <TranscoderBackendsSection active />
    </ColorModeProvider>,
  );
}

describe('TranscoderBackendsSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(window.electronAPI.getTranscoderStatus).mockResolvedValue([
      status('FFMPEG', true),
      status('FFTOOL', true),
      status('BMF', false),
    ]);
  });

  it('renders one tile per backend', async () => {
    renderSection();

    expect(screen.getByTestId('settings-backend-FFMPEG')).toBeInTheDocument();
    expect(screen.getByTestId('settings-backend-FFTOOL')).toBeInTheDocument();
    expect(screen.getByTestId('settings-backend-BMF')).toBeInTheDocument();
    await waitFor(() => expect(window.electronAPI.getTranscoderStatus).toHaveBeenCalled());
  });

  it('explains the availability on hover', async () => {
    renderSection();
    const beacon = await screen.findByTestId('settings-backend-BMF-beacon');

    expect(beacon).toBeInTheDocument();
    fireEvent.mouseEnter(screen.getByTestId('settings-backend-BMF'));
    const tooltip = await screen.findByRole('tooltip');
    expect(tooltip).toHaveTextContent('settings.transcoderBackends.tooltipUnavailable');
  });

  it('opens a detail card naming the tool and where it was found', async () => {
    renderSection();

    fireEvent.click(await screen.findByTestId('settings-backend-FFMPEG'));

    const details = await screen.findByTestId('settings-backend-FFMPEG-details');
    expect(details).toHaveTextContent('settings.transcoderBackends.descriptions.ffmpeg');
    expect(details).toHaveTextContent('/app/ffmpeg');
    expect(details).toHaveTextContent('settings.transcoderBackends.sourceBundled');
  });

  it('lists the missing executables of an unavailable backend', async () => {
    renderSection();

    fireEvent.click(await screen.findByTestId('settings-backend-BMF'));

    const details = await screen.findByTestId('settings-backend-BMF-details');
    expect(details).toHaveTextContent('settings.transcoderBackends.unavailable');
    expect(details).toHaveTextContent('ffprobe');
  });

  it('re-probes the backends when the refresh action is used', async () => {
    renderSection();
    await waitFor(() => expect(window.electronAPI.getTranscoderStatus).toHaveBeenCalledTimes(1));

    fireEvent.click(screen.getByTestId('settings-transcoder-backends-refresh'));

    await waitFor(() => expect(window.electronAPI.getTranscoderStatus).toHaveBeenCalledTimes(2));
  });

  it('does not probe the system while the section is not the visible tab', async () => {
    render(
      <ColorModeProvider>
        <TranscoderBackendsSection active={false} />
      </ColorModeProvider>,
    );

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(window.electronAPI.getTranscoderStatus).not.toHaveBeenCalled();
  });
});
