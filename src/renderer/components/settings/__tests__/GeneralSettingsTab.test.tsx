import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ColorModeProvider } from '../../../ColorModeContext';
import { useSettingsStore } from '../../../stores/settingsStore';
import GeneralSettingsTab from '../GeneralSettingsTab';

function renderTab() {
  return render(
    <ColorModeProvider>
      <GeneralSettingsTab />
    </ColorModeProvider>,
  );
}

describe('GeneralSettingsTab output folder', () => {
  beforeEach(() => {
    vi.mocked(window.electronAPI.isStoreManagedBuild).mockReturnValue(false);
    localStorage.clear();
    vi.clearAllMocks();
    useSettingsStore.setState({ outputFolder: '', defaultOutputFolder: '/media/Videos/EncodeX' });
    vi.mocked(window.electronAPI.setOutputFolder).mockResolvedValue('');
    vi.mocked(window.electronAPI.selectDirectory).mockResolvedValue(null);
  });

  it('commits a typed folder on blur and resets it', async () => {
    useSettingsStore.setState({ outputFolder: '/custom/output' });
    renderTab();
    const input = screen.getByPlaceholderText('/media/Videos/EncodeX');
    fireEvent.change(input, { target: { value: '/typed/output' } });
    fireEvent.blur(input);
    await waitFor(() => expect(window.electronAPI.setOutputFolder).toHaveBeenCalledWith('/typed/output'));
    await waitFor(() => expect(input).toHaveValue('/media/Videos/EncodeX'));
  });

  it('does not persist an unchanged folder on blur or a cancelled browse', async () => {
    vi.mocked(window.electronAPI.selectDirectory).mockResolvedValue(null);
    useSettingsStore.setState({ outputFolder: '/custom/output', defaultOutputFolder: '/media/Videos/EncodeX' });
    renderTab();
    const input = screen.getByPlaceholderText('/media/Videos/EncodeX');
    fireEvent.blur(input);
    fireEvent.click(screen.getByText('settings.outputFolderBrowse'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(window.electronAPI.setOutputFolder).not.toHaveBeenCalled();
  });

  it('stores a browsed folder and resets to the system default', async () => {
    vi.mocked(window.electronAPI.selectDirectory).mockResolvedValue('/browsed/output');
    vi.mocked(window.electronAPI.setOutputFolder).mockResolvedValue('/browsed/output');
    useSettingsStore.setState({ outputFolder: '/custom/output' });
    renderTab();
    fireEvent.click(screen.getByText('settings.outputFolderBrowse'));
    await waitFor(() => expect(window.electronAPI.setOutputFolder).toHaveBeenCalledWith('/browsed/output'));
    await waitFor(() => expect(useSettingsStore.getState().outputFolder).toBe('/browsed/output'));
    fireEvent.click(screen.getByTestId('settings-output-folder-reset'));
    await waitFor(() => expect(window.electronAPI.setOutputFolder).toHaveBeenCalledWith(''));
  });

  it('hides the launch-at-login control for Store builds', () => {
    vi.mocked(window.electronAPI.isStoreManagedBuild).mockReturnValue(true);
    renderTab();
    expect(screen.queryByTestId('settings-launch-at-login')).not.toBeInTheDocument();
  });
});
