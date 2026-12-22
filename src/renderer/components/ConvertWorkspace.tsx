import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGripVertical } from '@fortawesome/free-solid-svg-icons';
import {
  ConvertWorkspaceRoot,
  LayoutPanel,
  LayoutPanelContent,
  LayoutPanelHeader,
  LayoutPanelHeaderActions,
  LayoutPanelTitle,
  PanelDragHandle,
  ResizeHandle,
} from '../styles/Convert.styles';
import { useConvertLayoutStore } from '../stores/convertLayoutStore';
import { resizeConvertPanelWidths } from '../utils/convert-layout';
import type { ConvertPanelId } from '../stores/types';
import type { ConvertPanelInteraction, ConvertPanelInteractionMode, ConvertResizeEdge, ConvertWorkspaceProps } from './types';

const PANEL_IDS: ConvertPanelId[] = ['form', 'preview'];
const RESIZE_EDGES: ConvertResizeEdge[] = ['e', 'w'];
const NO_DRAG_OFFSET = { x: 0, y: 0 };

/**
 * Renders the Convert page workspace as draggable, resizable panels.
 *
 * The form and preview panels can be reordered by dragging their headers/handles
 * and resized from edge handles; keyboard arrow keys support the same interactions.
 * When `showPreview` is false, the workspace renders only the form panel in single-panel mode.
 */
export default function ConvertWorkspace({
  formTitle,
  previewTitle,
  formContent,
  previewContent,
  previewActions,
  showPreview = true,
}: ConvertWorkspaceProps) {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<Record<ConvertPanelId, HTMLDivElement | null>>({ form: null, preview: null });
  const interactionRef = useRef<ConvertPanelInteraction | null>(null);
  const previousRectsRef = useRef<Partial<Record<ConvertPanelId, DOMRect>> | null>(null);
  const animateLayoutRef = useRef(false);
  const dropTargetRef = useRef<ConvertPanelId | null>(null);
  const [draggingPanel, setDraggingPanel] = useState<ConvertPanelId | null>(null);
  const [dropTarget, setDropTarget] = useState<ConvertPanelId | null>(null);
  const [dragOffset, setDragOffset] = useState(NO_DRAG_OFFSET);
  const widths = useConvertLayoutStore((s) => s.widths);
  const order = useConvertLayoutStore((s) => s.order);
  const activePanel = useConvertLayoutStore((s) => s.activePanel);
  const setPanelWidths = useConvertLayoutStore((s) => s.setPanelWidths);
  const reorderPanels = useConvertLayoutStore((s) => s.reorderPanels);
  const focusPanel = useConvertLayoutStore((s) => s.focusPanel);

  const otherPanelId = (panel: ConvertPanelId) => PANEL_IDS.find((id) => id !== panel);
  const visiblePanels = useMemo(() => (showPreview ? order : order.filter((panel) => panel === 'form')), [order, showPreview]);

  const capturePanelRects = () => {
    const rects: Partial<Record<ConvertPanelId, DOMRect>> = {};
    PANEL_IDS.forEach((panel) => {
      const node = panelRefs.current[panel];
      if (node) rects[panel] = node.getBoundingClientRect();
    });
    previousRectsRef.current = rects;
    animateLayoutRef.current = true;
  };

  useLayoutEffect(() => {
    const rects = previousRectsRef.current;
    if (!rects || !animateLayoutRef.current) return;
    animateLayoutRef.current = false;
    previousRectsRef.current = null;
    visiblePanels.forEach((panel) => {
      const node = panelRefs.current[panel];
      const start = rects[panel];
      const end = node?.getBoundingClientRect();
      if (!node || !start || !end || typeof node.animate !== 'function') return;
      const dx = start.left - end.left;
      const dy = start.top - end.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      node.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], {
        duration: 180,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    });
  }, [visiblePanels]);

  const beginInteraction = (panel: ConvertPanelId, mode: ConvertPanelInteractionMode, event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    focusPanel(panel);
    if (mode === 'move') {
      setDraggingPanel(panel);
      setDragOffset(NO_DRAG_OFFSET);
      dropTargetRef.current = null;
      setDropTarget(null);
    }
    interactionRef.current = {
      pointerId: event.pointerId,
      panel,
      mode,
      originX: event.clientX,
      originY: event.clientY,
      widths: useConvertLayoutStore.getState().widths,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const finishInteraction = (event: ReactPointerEvent<HTMLElement>, commit: boolean) => {
    const interaction = interactionRef.current;
    if (!interaction || event.pointerId !== interaction.pointerId) return;
    event.stopPropagation();
    interactionRef.current = null;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (interaction.mode === 'move') {
      capturePanelRects();
      const target = dropTargetRef.current;
      if (commit && target) reorderPanels(interaction.panel, target);
      setDraggingPanel(null);
      setDragOffset(NO_DRAG_OFFSET);
      dropTargetRef.current = null;
      setDropTarget(null);
    }
  };

  const endInteraction = (event: ReactPointerEvent<HTMLElement>) => finishInteraction(event, true);
  const cancelInteraction = (event: ReactPointerEvent<HTMLElement>) => finishInteraction(event, false);

  const findDropTarget = (event: ReactPointerEvent<HTMLElement>, panel: ConvertPanelId) => {
    const otherId = otherPanelId(panel);
    if (!otherId) return null;
    const other = rootRef.current?.querySelector<HTMLElement>(`[data-panel-id="${otherId}"]`);
    const rect = other?.getBoundingClientRect();
    if (!rect) return null;
    const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    return inside ? otherId : null;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const interaction = interactionRef.current;
    if (!interaction || event.pointerId !== interaction.pointerId) return;
    event.preventDefault();
    event.stopPropagation();
    if (interaction.mode === 'move') {
      setDragOffset({
        x: event.clientX - interaction.originX,
        y: event.clientY - interaction.originY,
      });
      const target = findDropTarget(event, interaction.panel);
      dropTargetRef.current = target;
      setDropTarget(target);
      return;
    }
    const bounds = rootRef.current?.getBoundingClientRect();
    if (!bounds?.width) return;
    const dx = ((event.clientX - interaction.originX) / bounds.width) * 100;
    setPanelWidths(resizeConvertPanelWidths(interaction.widths, interaction.panel, interaction.mode, dx));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>, panel: ConvertPanelId, mode: ConvertPanelInteractionMode) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    focusPanel(panel);
    if (mode === 'move') {
      const otherId = otherPanelId(panel);
      if (otherId) {
        capturePanelRects();
        reorderPanels(panel, otherId);
      }
      return;
    }
    const step = event.shiftKey ? 5 : 1;
    const dx = event.key === 'ArrowRight' ? step : -step;
    setPanelWidths(resizeConvertPanelWidths(useConvertLayoutStore.getState().widths, panel, mode, dx));
  };

  const headerProps = (panel: ConvertPanelId) => ({
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if ((event.target as HTMLElement).closest('button')) return;
      beginInteraction(panel, 'move', event);
    },
    onPointerMove: handlePointerMove,
    onPointerUp: endInteraction,
    onPointerCancel: cancelInteraction,
  });

  const dragHandle = (panel: ConvertPanelId, title: string) => (
    <PanelDragHandle
      size="small"
      $dragging={draggingPanel === panel}
      aria-label={t('convert.dragPanel', { panel: title })}
      data-testid={`convert-drag-${panel}`}
      onPointerDown={(event) => beginInteraction(panel, 'move', event)}
      onPointerMove={handlePointerMove}
      onPointerUp={endInteraction}
      onPointerCancel={cancelInteraction}
      onKeyDown={(event) => handleKeyDown(event, panel, 'move')}
    >
      <FontAwesomeIcon icon={faGripVertical} />
    </PanelDragHandle>
  );

  const resizeHandles = (panel: ConvertPanelId, title: string) =>
    RESIZE_EDGES.map((edge) => (
      <ResizeHandle
        key={edge}
        size="small"
        $edge={edge}
        aria-label={t('convert.resizePanel', { panel: title, edge })}
        data-testid={`convert-resize-${panel}-${edge}`}
        onPointerDown={(event) => beginInteraction(panel, edge, event)}
        onPointerMove={handlePointerMove}
        onPointerUp={endInteraction}
        onPointerCancel={cancelInteraction}
        onKeyDown={(event) => handleKeyDown(event, panel, edge)}
      />
    ));

  const renderPanel = (panel: ConvertPanelId) => {
    const isPreview = panel === 'preview';
    const title = isPreview ? previewTitle : formTitle;
    const content = isPreview ? previewContent : formContent;
    const isDragging = draggingPanel === panel;
    const isDropTarget = dropTarget === panel;
    return (
      <LayoutPanel
        key={panel}
        ref={(node) => {
          panelRefs.current[panel] = node;
        }}
        data-panel-id={panel}
        data-testid={`convert-${panel}-panel`}
        data-dragging={isDragging ? 'true' : undefined}
        data-drop-target={isDropTarget ? 'true' : undefined}
        $width={widths[panel]}
        $single={!showPreview}
        $active={activePanel === panel}
        $dragging={isDragging}
        $dropTarget={isDropTarget}
        $dragOffset={isDragging ? dragOffset : NO_DRAG_OFFSET}
        style={isDragging ? { transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) scale(1.02)` } : undefined}
      >
        <LayoutPanelHeader {...headerProps(panel)} $dragging={isDragging}>
          <LayoutPanelTitle variant="subtitle1" component="div">
            {title}
          </LayoutPanelTitle>
          <LayoutPanelHeaderActions>
            {isPreview ? previewActions : null}
            {dragHandle(panel, title)}
          </LayoutPanelHeaderActions>
        </LayoutPanelHeader>
        <LayoutPanelContent>{content}</LayoutPanelContent>
        {resizeHandles(panel, title)}
      </LayoutPanel>
    );
  };

  return (
    <ConvertWorkspaceRoot ref={rootRef} data-testid="convert-workspace">
      {visiblePanels.map(renderPanel)}
    </ConvertWorkspaceRoot>
  );
}
