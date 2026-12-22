import { clamp } from '../../shared/math';
import type { ConvertResizeEdge } from '../components/types';
import type { ConvertPanelId, ConvertPanelWidths } from '../stores/types';

export const CONVERT_PANEL_MIN_WIDTH = 20;

/**
 * Clamps Convert workspace panel widths to the supported range.
 *
 * Ensures the form panel stays within `[CONVERT_PANEL_MIN_WIDTH, 100 - CONVERT_PANEL_MIN_WIDTH]`
 * and derives the preview width so both panels always sum to 100.
 */
export function clampConvertPanelWidths(widths: ConvertPanelWidths): ConvertPanelWidths {
  const form = clamp(widths.form, CONVERT_PANEL_MIN_WIDTH, 100 - CONVERT_PANEL_MIN_WIDTH);
  return { form, preview: 100 - form };
}

/**
 * Computes new Convert panel widths after a resize drag.
 *
 * Applies `dx` relative to the dragged `edge` for the targeted `panel`, clamps
 * the result to the minimum width, and returns a normalized width pair that sums
 * to 100.
 */
export function resizeConvertPanelWidths(
  widths: ConvertPanelWidths,
  panel: ConvertPanelId,
  edge: ConvertResizeEdge,
  dx: number,
): ConvertPanelWidths {
  const delta = edge === 'e' ? dx : -dx;
  const next = clamp(widths[panel] + delta, CONVERT_PANEL_MIN_WIDTH, 100 - CONVERT_PANEL_MIN_WIDTH);
  return panel === 'form' ? { form: next, preview: 100 - next } : { form: 100 - next, preview: next };
}
