import { describe, it, expect } from 'vitest';
import { clampConvertPanelWidths, resizeConvertPanelWidths } from '../convert-layout';

describe('convert layout geometry', () => {
  it('keeps both panel widths within the minimum and summing to 100', () => {
    expect(clampConvertPanelWidths({ form: 64, preview: 36 })).toEqual({ form: 64, preview: 36 });
    expect(clampConvertPanelWidths({ form: 5, preview: 95 })).toEqual({ form: 20, preview: 80 });
    expect(clampConvertPanelWidths({ form: 120, preview: -20 })).toEqual({ form: 80, preview: 20 });
  });

  it('resizes from the east edge by growing the dragged panel', () => {
    expect(resizeConvertPanelWidths({ form: 64, preview: 36 }, 'preview', 'e', 10)).toEqual({
      form: 54,
      preview: 46,
    });
  });

  it('resizes from the west edge by shrinking the dragged panel', () => {
    expect(resizeConvertPanelWidths({ form: 64, preview: 36 }, 'form', 'w', 10)).toEqual({
      form: 54,
      preview: 46,
    });
  });

  it('keeps the minimum widths when dragging past the opposite edge', () => {
    expect(resizeConvertPanelWidths({ form: 64, preview: 36 }, 'preview', 'w', -100)).toEqual({
      form: 20,
      preview: 80,
    });
  });
});
