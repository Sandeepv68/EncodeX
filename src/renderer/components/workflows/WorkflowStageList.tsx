/** Stage list and creation controls for the Workflows editor. */

import { useTranslation } from 'react-i18next';
import { Button, TextField } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGripVertical, faPlus } from '@fortawesome/free-solid-svg-icons';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import { currentWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import {
  EditorPanel,
  LibraryField,
  LibraryItemIcon,
  LibraryRow,
  LibrarySection,
  PanelHint,
  PanelTitle,
  StageDragHandle,
  StageItem,
  StageStatusRow,
  StatusChip,
} from '../../styles/Workflows.styles';
import type { WorkflowStageListProps } from './Workflow.types';
import { WORKFLOW_STAGE_DND_MIME } from './WorkflowNode.types';
import { WORKFLOW_KIND_ICON } from './workflowKindIcons';
import type { DragEvent } from 'react';

/** Lists stage nodes, lets users rename them, and creates new stages. */
export default function WorkflowStageList({ embedded = false }: WorkflowStageListProps) {
  const { t } = useTranslation();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const stages = activeDefinition?.graph.nodes.filter((node) => node.kind === WORKFLOW_KIND.STAGE) ?? [];
  const addStage = useWorkflowStore((state) => state.addStage);
  const renameStage = useWorkflowStore((state) => state.renameStage);
  const selectNode = useWorkflowStore((state) => state.selectNode);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const currentRun = useWorkflowStore(currentWorkflowRun);

  const handleStageDragStart = (event: DragEvent<HTMLButtonElement>, stageId: string) => {
    event.dataTransfer.setData(WORKFLOW_STAGE_DND_MIME, stageId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const content = (
    <>
      <PanelTitle variant="h2">{t('workflows.stagesTitle')}</PanelTitle>
      <PanelHint>{t('workflows.stagesHint')}</PanelHint>
      <Button
        data-testid="workflow-add-stage"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faPlus} />}
        onClick={() => addStage(t('workflows.newStage'))}
      >
        {t('workflows.addStage')}
      </Button>
      <LibrarySection>
        {stages.map((stage) => {
          const status = currentRun?.stageStatuses?.[stage.id];
          const stageName = stage.data.kind === WORKFLOW_KIND.STAGE ? stage.data.name : stage.label;
          return (
            <StageItem key={stage.id}>
              <LibraryRow>
                <StageDragHandle
                  size="small"
                  data-testid={`workflow-stage-drag-${stage.id}`}
                  aria-label={t('workflows.dragStage', { name: stageName })}
                  draggable
                  onDragStart={(event) => handleStageDragStart(event, stage.id)}
                >
                  <FontAwesomeIcon icon={faGripVertical} />
                </StageDragHandle>
                <LibraryItemIcon>
                  <FontAwesomeIcon icon={WORKFLOW_KIND_ICON.stage} />
                </LibraryItemIcon>
                <LibraryField>
                  <TextField
                    size="small"
                    fullWidth
                    value={stageName}
                    onChange={(event) => renameStage(stage.id, event.target.value)}
                    onFocus={() => selectNode(stage.id)}
                    aria-label={t('workflows.fields.stageName')}
                    color={stage.id === selectedNodeId ? 'primary' : undefined}
                  />
                </LibraryField>
              </LibraryRow>
              <StageStatusRow>
                <StatusChip label={t(`workflows.status.${status ?? WORKFLOW_RUN_STATUS.QUEUED}`)} $status={status} variant="outlined" />
              </StageStatusRow>
            </StageItem>
          );
        })}
      </LibrarySection>
    </>
  );

  if (embedded) return content;

  return (
    <EditorPanel role="complementary" aria-label={t('workflows.stagesLabel')}>
      {content}
    </EditorPanel>
  );
}
