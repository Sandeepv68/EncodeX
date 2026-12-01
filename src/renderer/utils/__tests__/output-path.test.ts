import { afterEach, describe, expect, it } from 'vitest';
import { useSettingsStore } from '../../stores/settingsStore';
import { defaultOutputDir, defaultOutputPath, defaultOutputPathWithExtension, outputFileNameForInput } from '../output-path';

describe('renderer output paths', () => {
  afterEach(() => {
    useSettingsStore.setState({ outputFolder: '' });
  });

  it('uses the global folder while preserving the input filename and suffix', () => {
    useSettingsStore.setState({ outputFolder: '/global/EncodeX' });
    expect(defaultOutputPath('/input/clip.mp4', 'webm', '_converted')).toBe('/global/EncodeX/clip_converted.webm');
    expect(defaultOutputDir('/input/clip.mp4')).toBe('/global/EncodeX');
  });

  it('supports Windows paths and replacing only the extension', () => {
    useSettingsStore.setState({ outputFolder: 'C:\\Users\\name\\Videos\\EncodeX' });
    expect(defaultOutputPathWithExtension('D:\\media\\clip.mkv', 'mp4')).toBe('C:\\Users\\name\\Videos\\EncodeX\\clip.mp4');
    expect(outputFileNameForInput('D:\\media\\clip.mkv', '.mp4')).toBe('clip.mp4');
  });

  it('falls back to the source directory before the global setting hydrates', () => {
    expect(defaultOutputPath('/input/clip.mp4', 'mp4', '_cut')).toBe('/input/clip_cut.mp4');
  });
});
