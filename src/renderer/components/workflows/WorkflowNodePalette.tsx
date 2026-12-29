/** Draggable palette of node kinds for the Workflows canvas. */

import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleInfo, faGripVertical } from '@fortawesome/free-solid-svg-icons';
import { WORKFLOW_NODE_KINDS } from '../../../shared/workflows/node-kinds';
import { workflowPaletteNodeKinds } from '../../../shared/workflows/next-kinds';
import { WORKFLOW_KIND } from '../../../shared/workflows/types';
import type { WorkflowMediaKind, WorkflowNodeKind } from '../../../shared/workflows/types';
import { useWorkflowStore } from '../../stores/workflowStore';
import {
  EditorPanel,
  LibraryBody,
  LibraryDragHandle,
  LibraryHintButton,
  LibraryItemIcon,
  LibraryItemLabel,
  LibrarySection,
  LibrarySectionHeader,
  LibrarySectionTitle,
  PaletteItem,
  PanelHint,
} from '../../styles/Workflows.styles';
import TooltipIfEnabled from '../TooltipIfEnabled';
import { WORKFLOW_DND_MIME } from './WorkflowNode.types';
import type { WorkflowNodePaletteProps } from './Workflow.types';
import { WORKFLOW_KIND_ICON } from './workflowKindIcons';
import type { DragEvent } from 'react';

/** Shows the available node kinds and supports click-to-add or drag-to-canvas. */
export default function WorkflowNodePalette({ embedded = false, collapsed = false, layout = 'vertical' }: WorkflowNodePaletteProps) {
  const { t } = useTranslation();
  const isHorizontal = layout === 'horizontal';
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const addNode = useWorkflowStore((state) => state.addNode);
  const rawDetectedMediaKind = useWorkflowStore((state) => state.detectedMediaKind);
  const detectedMediaKind = rawDetectedMediaKind ?? 'unknown';
  const inputNode = activeDefinition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
  const inputMediaKind = inputNode?.data.kind === WORKFLOW_KIND.INPUT ? inputNode.data.mediaKind : undefined;
  const effectiveMediaKind: WorkflowMediaKind = detectedMediaKind !== 'unknown' ? detectedMediaKind : (inputMediaKind ?? 'unknown');
  const selectedNode = selectedNodeId ? activeDefinition?.graph.nodes.find((node) => node.id === selectedNodeId) : undefined;
  const isFiltered = !selectedNode && effectiveMediaKind !== 'unknown';
  const visibleKinds = workflowPaletteNodeKinds(activeDefinition, selectedNodeId, rawDetectedMediaKind);

  const handleDragStart = (event: DragEvent<HTMLButtonElement>, kind: string) => {
    event.dataTransfer.setData(WORKFLOW_DND_MIME, kind);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleAdd = (kind: string) => {
    const state = useWorkflowStore.getState();
    const definition = state.activeDefinition;
    if (!definition) return;
    const selected = state.selectedNodeId
      ? definition.graph.nodes.find((workflowNode) => workflowNode.id === state.selectedNodeId)
      : undefined;
    const position = selected ? { x: selected.position.x + 1, y: selected.position.y } : { x: 1, y: definition.graph.nodes.length * 2 };
    const id = addNode(kind as (typeof WORKFLOW_NODE_KINDS)[number], position);
    if (!selected || !id) return;

    if (selected.kind === WORKFLOW_KIND.OUTPUT) {
      const incoming = definition.graph.edges.filter((edge) => edge.target === selected.id);
      for (const edge of incoming) state.removeEdge(edge.id);
      for (const edge of incoming) {
        state.addEdge({
          id: '',
          source: edge.source,
          target: id,
          sourceHandle: edge.sourceHandle,
          targetHandle: undefined,
        });
      }
      state.addEdge({ id: '', source: id, target: selected.id });
      return;
    }

    if (kind === WORKFLOW_KIND.OUTPUT) {
      state.addEdge({ id: '', source: selected.id, target: id });
      return;
    }

    const outgoing = definition.graph.edges.filter((edge) => edge.source === selected.id);
    for (const edge of outgoing) state.removeEdge(edge.id);
    state.addEdge({ id: '', source: selected.id, target: id });
    for (const edge of outgoing) {
      state.addEdge({
        id: '',
        source: id,
        target: edge.target,
        sourceHandle: edge.sourceHandle,
        targetHandle: undefined,
      });
    }
  };

  const filteredHint = isFiltered
    ? t('workflows.paletteFilteredHint', { mediaKind: t(`workflows.mediaKind.${effectiveMediaKind}`) })
    : null;
  const hintLabel = filteredHint ? `${filteredHint} ${t('workflows.paletteHint')}` : t('workflows.paletteHint');

  /** Builds one palette button; the label is dropped in the condensed rail. */
  const paletteButton = (kind: WorkflowNodeKind, label: string, index: number, reactKey?: string) => (
    <PaletteItem
      key={reactKey}
      data-testid={`workflow-palette-${kind}`}
      draggable
      variant="text"
      $collapsed={collapsed}
      $index={index}
      $layout={layout}
      onDragStart={(event) => handleDragStart(event, kind)}
      onClick={() => handleAdd(kind)}
      aria-label={label}
    >
      <LibraryDragHandle $collapsed={collapsed} aria-hidden="true">
        <FontAwesomeIcon icon={faGripVertical} />
      </LibraryDragHandle>
      <LibraryItemIcon>
        <FontAwesomeIcon icon={WORKFLOW_KIND_ICON[kind]} />
      </LibraryItemIcon>
      <LibraryItemLabel $collapsed={collapsed} $layout={layout}>
        {label}
      </LibraryItemLabel>
    </PaletteItem>
  );

  const content = (
    <>
      {!isHorizontal && (
        <>
          <LibrarySectionHeader $collapsed={collapsed}>
            {!collapsed && (
              <LibrarySectionTitle variant="h2" $collapsed={collapsed}>
                {t('workflows.paletteTitle')}
              </LibrarySectionTitle>
            )}
            {collapsed && (
              <TooltipIfEnabled title={hintLabel} placement="right">
                <LibraryHintButton size="small" data-testid="workflow-palette-hint" aria-label={hintLabel}>
                  <FontAwesomeIcon icon={faCircleInfo} />
                </LibraryHintButton>
              </TooltipIfEnabled>
            )}
          </LibrarySectionHeader>
          {!collapsed && <PanelHint>{t('workflows.paletteHint')}</PanelHint>}
          {!collapsed && filteredHint && <PanelHint data-testid="workflow-palette-filtered-hint">{filteredHint}</PanelHint>}
        </>
      )}
      <LibraryBody $layout={layout}>
        {isHorizontal && collapsed && (
          <TooltipIfEnabled title={hintLabel} placement="bottom">
            <LibraryHintButton size="small" data-testid="workflow-palette-hint" aria-label={hintLabel}>
              <FontAwesomeIcon icon={faCircleInfo} />
            </LibraryHintButton>
          </TooltipIfEnabled>
        )}
        {isHorizontal && !collapsed && filteredHint && <PanelHint data-testid="workflow-palette-filtered-hint">{filteredHint}</PanelHint>}
        <LibrarySection $collapsed={collapsed} $layout={layout}>
          {visibleKinds.map((kind, index) => {
            const label = t(`workflows.node.${kind}`);
            return collapsed ? (
              <TooltipIfEnabled key={kind} title={label} placement={isHorizontal ? 'bottom' : 'right'}>
                {paletteButton(kind as WorkflowNodeKind, label, index)}
              </TooltipIfEnabled>
            ) : (
              paletteButton(kind as WorkflowNodeKind, label, index, kind)
            );
          })}
        </LibrarySection>
      </LibraryBody>
    </>
  );

  if (embedded) return content;

  return (
    <EditorPanel role="complementary" aria-label={t('workflows.paletteLabel')}>
      {content}
    </EditorPanel>
  );
}
