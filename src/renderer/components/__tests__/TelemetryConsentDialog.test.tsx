import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import TelemetryConsentDialog from '../TelemetryConsentDialog';
import { useSettingsStore } from '../../stores/settingsStore';
import { useTermsStore } from '../../stores/termsStore';

const setTelemetryEnabled = vi.fn();

describe('TelemetryConsentDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(window.electronAPI.isStoreManagedBuild).mockReturnValue(true);
    useSettingsStore.setState({ telemetryConsentAnswered: false, setTelemetryEnabled });
    useTermsStore.setState({ requiresAcceptance: false });
  });

  it('stays closed outside Store-managed builds', () => {
    vi.mocked(window.electronAPI.isStoreManagedBuild).mockReturnValue(false);
    render(<TelemetryConsentDialog />);
    expect(screen.queryByTestId('telemetry-consent-dialog')).not.toBeInTheDocument();
  });

  it('stays closed after consent has been answered', () => {
    useSettingsStore.setState({ telemetryConsentAnswered: true });
    render(<TelemetryConsentDialog />);
    expect(screen.queryByTestId('telemetry-consent-dialog')).not.toBeInTheDocument();
  });

  it('waits until terms acceptance is complete', () => {
    useTermsStore.setState({ requiresAcceptance: true });
    render(<TelemetryConsentDialog />);
    expect(screen.queryByTestId('telemetry-consent-dialog')).not.toBeInTheDocument();
  });

  it('explains the collection scope and links the privacy policy', () => {
    render(<TelemetryConsentDialog />);
    expect(screen.getByTestId('telemetry-consent-dialog')).toBeInTheDocument();
    expect(screen.getByText('telemetryConsent.title')).toBeInTheDocument();
    expect(screen.getByText('telemetryConsent.description')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'telemetryConsent.privacy' })).toHaveAttribute('href', 'https://encodex.in/privacy');
  });

  it('ignores Escape without recording a consent answer', () => {
    render(<TelemetryConsentDialog />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape', code: 'Escape' });
    expect(setTelemetryEnabled).not.toHaveBeenCalled();
    expect(screen.getByTestId('telemetry-consent-dialog')).toBeInTheDocument();
  });

  it('allows telemetry when accepted', () => {
    render(<TelemetryConsentDialog />);
    fireEvent.click(screen.getByTestId('telemetry-consent-accept'));
    expect(setTelemetryEnabled).toHaveBeenCalledWith(true);
  });

  it('declines telemetry when rejected', () => {
    render(<TelemetryConsentDialog />);
    fireEvent.click(screen.getByTestId('telemetry-consent-decline'));
    expect(setTelemetryEnabled).toHaveBeenCalledWith(false);
  });
});
