import { create } from 'zustand';
import { clampConvertPanelWidths } from '../utils/convert-layout';
import type { ConvertLayoutSnapshot, ConvertLayoutState, ConvertPanelId, ConvertPanelWidths } from './types';

const DEFAULT_LAYOUT: ConvertLayoutSnapshot = {
  widths: { form: 64, preview: 36 },
  order: ['form', 'preview'],
  activePanel: null,
};

function cloneLayout(layout: ConvertLayoutSnapshot): ConvertLayoutSnapshot {
  return {
    widths: { ...layout.widths },
    order: [...layout.order],
    activePanel: layout.activePanel,
  };
}

export const useConvertLayoutStore = create<ConvertLayoutState>((set) => ({
  ...cloneLayout(DEFAULT_LAYOUT),
  setPanelWidths: (widths: ConvertPanelWidths) => set({ widths: clampConvertPanelWidths(widths) }),
  reorderPanels: (id: ConvertPanelId, overId: ConvertPanelId) =>
    set((state) => {
      const order = [...state.order];
      const from = order.indexOf(id);
      const to = order.indexOf(overId);
      if (from < 0 || to < 0 || from === to) return state;
      [order[from], order[to]] = [order[to], order[from]];
      return { order };
    }),
  focusPanel: (id: ConvertPanelId) => set({ activePanel: id }),
  resetLayout: () => set(cloneLayout(DEFAULT_LAYOUT)),
}));
