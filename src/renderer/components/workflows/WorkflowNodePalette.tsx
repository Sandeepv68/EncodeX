/** Draggable palette of node kinds for the Workflows canvas. */

import { useTranslation } from 'react-i18next';
import {
  WORKFLOW_NODE_KINDS,
  workflowOperationSupportsMedia,
  isExecutableWorkflowNodeKind,
} from '../../../shared/workflows/node-kinds';
import { WORKFLOW_KIND } from '../../../shared/workflows/types';
import type { WorkflowMediaKind } from '../../../shared/workflows/types';
import { useWorkflowStore } from '../../stores/workflowStore';
import { EditorPanel, PaletteItem, PanelHint, PanelTitle } from '../../styles/Workflows.styles';
import { WORKFLOW_DND_MIME } from './WorkflowNode.types';
import type { DragEvent } from 'react';

/** Shows the available node kinds and supports click-to-add or drag-to-canvas. */
export default function WorkflowNodePalette() {
  const { t } = useTranslation();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const addNode = useWorkflowStore((state) => state.addNode);
  const detectedMediaKind = useWorkflowStore((state) => state.detectedMediaKind) ?? 'unknown';
  const inputNode = activeDefinition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
  const inputMediaKind = inputNode?.data.kind === WORKFLOW_KIND.INPUT ? inputNode.data.mediaKind : undefined;
  const effectiveMediaKind: WorkflowMediaKind = detectedMediaKind !== 'unknown' ? detectedMediaKind : (inputMediaKind ?? 'unknown');
  const isFiltered = effectiveMediaKind !== 'unknown';
  const visibleKinds = WORKFLOW_NODE_KINDS.filter(
    (kind) => !isExecutableWorkflowNodeKind(kind) || !isFiltered || workflowOperationSupportsMedia(kind, effectiveMediaKind),
  );

  const handleDragStart = (event: DragEvent<HTMLButtonElement>, kind: string) => {
    event.dataTransfer.setData(WORKFLOW_DND_MIME, kind);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleAdd = (kind: string) => {
    const count = activeDefinition?.graph.nodes.length ?? 0;
    addNode(kind as (typeof WORKFLOW_NODE_KINDS)[number], { x: 1, y: count * 2 });
  };

  return (
    <EditorPanel role="complementary" aria-label={t('workflows.paletteLabel')}>
      <PanelTitle variant="h2">{t('workflows.paletteTitle')}</PanelTitle>
      <PanelHint>{t('workflows.paletteHint')}</PanelHint>
      {isFiltered && (
        <PanelHint>{t('workflows.paletteFilteredHint', { mediaKind: t(`workflows.mediaKind.${effectiveMediaKind}`) })}</PanelHint>
      )}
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
          {t(`workflows.node.${kind}`)}
        </PaletteItem>
      ))}
    </EditorPanel>
  );
}
