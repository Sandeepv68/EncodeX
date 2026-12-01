import { describe, it, expect, beforeEach } from 'vitest';
import { useConvertLayoutStore } from '../convertLayoutStore';

describe('useConvertLayoutStore', () => {
  beforeEach(() => {
    useConvertLayoutStore.getState().resetLayout();
  });

  it('starts with the default side-by-side layout', () => {
    const state = useConvertLayoutStore.getState();
    expect(state.widths).toEqual({ form: 64, preview: 36 });
    expect(state.order).toEqual(['form', 'preview']);
  });

  it('keeps panel widths in memory across reads and sanitizes them', () => {
    useConvertLayoutStore.getState().setPanelWidths({ form: 5, preview: 95 });
    expect(useConvertLayoutStore.getState().widths).toEqual({ form: 20, preview: 80 });
  });

  it('swaps panel order', () => {
    useConvertLayoutStore.getState().reorderPanels('preview', 'form');
    expect(useConvertLayoutStore.getState().order).toEqual(['preview', 'form']);
  });

  it('tracks the active panel and clears it on reset', () => {
    useConvertLayoutStore.getState().focusPanel('preview');
    expect(useConvertLayoutStore.getState().activePanel).toBe('preview');
    useConvertLayoutStore.getState().resetLayout();
    expect(useConvertLayoutStore.getState().activePanel).toBeNull();
  });
});
