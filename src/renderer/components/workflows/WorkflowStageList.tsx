/** Stage list and creation controls for the Workflows editor. */

import { useTranslation } from 'react-i18next';
import { Button, TextField } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus } from '@fortawesome/free-solid-svg-icons';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import { currentWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import { EditorPanel, LibraryRow, PanelHint, PanelTitle, StatusChip } from '../../styles/Workflows.styles';

/** Lists stage nodes, lets users rename them, and creates new stages. */
export default function WorkflowStageList() {
  const { t } = useTranslation();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const stages = activeDefinition?.graph.nodes.filter((node) => node.kind === WORKFLOW_KIND.STAGE) ?? [];
  const addStage = useWorkflowStore((state) => state.addStage);
  const renameStage = useWorkflowStore((state) => state.renameStage);
  const selectNode = useWorkflowStore((state) => state.selectNode);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const currentRun = useWorkflowStore(currentWorkflowRun);

  return (
    <EditorPanel role="complementary" aria-label={t('workflows.stagesLabel')}>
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
      {stages.map((stage) => {
        const status = currentRun?.stageStatuses?.[stage.id];
        return (
          <LibraryRow key={stage.id}>
            <TextField
              size="small"
              fullWidth
              value={stage.data.kind === WORKFLOW_KIND.STAGE ? stage.data.name : stage.label}
              onChange={(event) => renameStage(stage.id, event.target.value)}
              onFocus={() => selectNode(stage.id)}
              aria-label={t('workflows.fields.stageName')}
              color={stage.id === selectedNodeId ? 'primary' : undefined}
            />
            <StatusChip label={t(`workflows.status.${status ?? WORKFLOW_RUN_STATUS.QUEUED}`)} $status={status} variant="outlined" />
          </LibraryRow>
        );
      })}
    </EditorPanel>
  );
}
