/** Draggable palette of node kinds for the Workflows canvas. */

import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGripVertical } from '@fortawesome/free-solid-svg-icons';
import { WORKFLOW_NODE_KINDS, workflowOperationSupportsMedia, isExecutableWorkflowNodeKind } from '../../../shared/workflows/node-kinds';
import { WORKFLOW_KIND } from '../../../shared/workflows/types';
import type { WorkflowMediaKind } from '../../../shared/workflows/types';
import { useWorkflowStore } from '../../stores/workflowStore';
import {
  EditorPanel,
  LibraryDragHandle,
  LibraryItemIcon,
  LibraryItemLabel,
  LibrarySection,
  PaletteItem,
  PanelHint,
  PanelTitle,
} from '../../styles/Workflows.styles';
import { WORKFLOW_DND_MIME } from './WorkflowNode.types';
import type { WorkflowNodePaletteProps } from './Workflow.types';
import { WORKFLOW_KIND_ICON } from './workflowKindIcons';
import type { DragEvent } from 'react';

/** Shows the available node kinds and supports click-to-add or drag-to-canvas. */
export default function WorkflowNodePalette({ embedded = false }: WorkflowNodePaletteProps) {
  const { t } = useTranslation();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const addNode = useWorkflowStore((state) => state.addNode);
  const detectedMediaKind = useWorkflowStore((state) => state.detectedMediaKind) ?? 'unknown';
  const inputNode = activeDefinition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
  const inputMediaKind = inputNode?.data.kind === WORKFLOW_KIND.INPUT ? inputNode.data.mediaKind : undefined;
  const effectiveMediaKind: WorkflowMediaKind = detectedMediaKind !== 'unknown' ? detectedMediaKind : (inputMediaKind ?? 'unknown');
  const isFiltered = effectiveMediaKind !== 'unknown';
  const visibleKinds = WORKFLOW_NODE_KINDS.filter(
    (kind) =>
      kind !== WORKFLOW_KIND.STAGE &&
      (!isExecutableWorkflowNodeKind(kind) || !isFiltered || workflowOperationSupportsMedia(kind, effectiveMediaKind)),
  );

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
    const stageId = selected ? (selected.kind === WORKFLOW_KIND.STAGE ? selected.id : selected.stageId) : undefined;
    const position = selected ? { x: selected.position.x + 1, y: selected.position.y } : { x: 1, y: definition.graph.nodes.length * 2 };
    const id = addNode(kind as (typeof WORKFLOW_NODE_KINDS)[number], position, stageId);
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

    const outgoing = definition.graph.edges.filter((edge) => edge.source === selected.id);
    for (const edge of outgoing) state.removeEdge(edge.id);
    state.addEdge({ id: '', source: selected.id, target: id });
    for (const edge of outgoing) {
      state.addEdge({
        id: '',
        source: id,
        target: edge.target,
        sourceHandle: undefined,
        targetHandle: edge.targetHandle,
      });
    }
  };

  const content = (
    <>
      <PanelTitle variant="h2">{t('workflows.paletteTitle')}</PanelTitle>
      <PanelHint>{t('workflows.paletteHint')}</PanelHint>
      {isFiltered && (
        <PanelHint>{t('workflows.paletteFilteredHint', { mediaKind: t(`workflows.mediaKind.${effectiveMediaKind}`) })}</PanelHint>
      )}
      <LibrarySection>
        {visibleKinds.map((kind) => (
          <PaletteItem
            key={kind}
            data-testid={`workflow-palette-${kind}`}
            draggable
            variant="text"
            onDragStart={(event) => handleDragStart(event, kind)}
            onClick={() => handleAdd(kind)}
            aria-label={t(`workflows.node.${kind}`)}
          >
            <LibraryDragHandle aria-hidden="true">
              <FontAwesomeIcon icon={faGripVertical} />
            </LibraryDragHandle>
            <LibraryItemIcon>
              <FontAwesomeIcon icon={WORKFLOW_KIND_ICON[kind]} />
            </LibraryItemIcon>
            <LibraryItemLabel>{t(`workflows.node.${kind}`)}</LibraryItemLabel>
          </PaletteItem>
        ))}
      </LibrarySection>
    </>
  );

  if (embedded) return content;

  return (
    <EditorPanel role="complementary" aria-label={t('workflows.paletteLabel')}>
      {content}
    </EditorPanel>
  );
}
