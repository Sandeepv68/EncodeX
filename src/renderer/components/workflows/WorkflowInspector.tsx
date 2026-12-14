/** Inspector for the selected node on the Workflows canvas. */

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FormControl, InputLabel, MenuItem, Select, TextField } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import type { WorkflowMediaKind } from '../../../shared/workflows/types';
import { WORKFLOW_BACKENDS } from '../../../shared/workflows/defaults';
import { WORKFLOW_KIND } from '../../../shared/workflows/types';
import { useWorkflowStore } from '../../stores/workflowStore';
import { EditorPanel, PanelHint, PanelTitle } from '../../styles/Workflows.styles';
import WorkflowOperationFields from './WorkflowOperationFields';
import type { WorkflowInspectorProps } from './Workflow.types';

/** Edits the label, payload, and stage assignment of the selected node. */
export default function WorkflowInspector({ embedded = false }: WorkflowInspectorProps) {
  const { t } = useTranslation();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const updateNode = useWorkflowStore((state) => state.updateNode);
  const removeNode = useWorkflowStore((state) => state.removeNode);
  const detectedMediaKind = useWorkflowStore((state) => state.detectedMediaKind);
  const node = activeDefinition?.graph.nodes.find((item) => item.id === selectedNodeId);

  const renderPanel = (content: ReactNode) =>
    embedded ? (
      <>{content}</>
    ) : (
      <EditorPanel role="complementary" aria-label={t('workflows.inspectorLabel')}>
        <PanelTitle variant="h2">{t('workflows.inspectorTitle')}</PanelTitle>
        {content}
      </EditorPanel>
    );

  if (!node) {
    return renderPanel(<PanelHint>{t('workflows.inspectorEmpty')}</PanelHint>);
  }

  const inputData = node.data.kind === WORKFLOW_KIND.INPUT ? node.data : null;
  const outputData = node.data.kind === WORKFLOW_KIND.OUTPUT ? node.data : null;

  return renderPanel(
    <>
      <TextField
        data-testid="workflow-node-label"
        size="small"
        label={t('workflows.fields.label')}
        value={node.label}
        onChange={(event) => updateNode(node.id, { label: event.target.value })}
      />
      <PanelHint>{t(`workflows.node.${node.kind}`)}</PanelHint>

      {node.data.kind === WORKFLOW_KIND.INPUT && (
        <TextField
          data-testid="workflow-input-path"
          size="small"
          label={t('workflows.fields.inputPath')}
          value={inputData?.path ?? ''}
          onChange={(event) => updateNode(node.id, { data: { kind: WORKFLOW_KIND.INPUT, path: event.target.value } })}
        />
      )}

      {node.data.kind === WORKFLOW_KIND.INPUT && detectedMediaKind && detectedMediaKind !== 'unknown' && (
        <PanelHint>{t('workflows.detectedMediaKind', { mediaKind: t(`workflows.mediaKind.${detectedMediaKind}`) })}</PanelHint>
      )}

      {node.data.kind === WORKFLOW_KIND.STAGE && (
        <TextField
          data-testid="workflow-stage-name"
          size="small"
          label={t('workflows.fields.stageName')}
          value={node.data.name}
          onChange={(event) => updateNode(node.id, { data: { kind: WORKFLOW_KIND.STAGE, name: event.target.value } })}
        />
      )}

      {node.data.kind === WORKFLOW_KIND.OUTPUT && (
        <>
          <TextField
            data-testid="workflow-output-path"
            size="small"
            label={t('workflows.fields.outputPath')}
            value={outputData?.path ?? ''}
            onChange={(event) => updateNode(node.id, { data: { kind: WORKFLOW_KIND.OUTPUT, path: event.target.value } })}
          />
          <TextField
            data-testid="workflow-output-extension"
            size="small"
            label={t('workflows.fields.extension')}
            value={outputData?.extension ?? ''}
            onChange={(event) =>
              updateNode(node.id, { data: { kind: WORKFLOW_KIND.OUTPUT, path: outputData?.path ?? '', extension: event.target.value } })
            }
          />
        </>
      )}

      {node.data.kind !== WORKFLOW_KIND.INPUT && node.data.kind !== WORKFLOW_KIND.STAGE && node.data.kind !== WORKFLOW_KIND.OUTPUT && (
        <WorkflowOperationFields node={node} defaultBackend={activeDefinition?.settings.defaultBackend ?? WORKFLOW_BACKENDS[0]} />
      )}

      {node.data.kind === WORKFLOW_KIND.INPUT && (
        <FormControl size="small" fullWidth>
          <InputLabel id="workflow-media-kind-label">{t('workflows.fields.mediaKind')}</InputLabel>
          <Select
            data-testid="workflow-media-kind"
            labelId="workflow-media-kind-label"
            label={t('workflows.fields.mediaKind')}
            value={inputData?.mediaKind ?? 'unknown'}
            onChange={(event: SelectChangeEvent) =>
              updateNode(node.id, {
                data: { kind: WORKFLOW_KIND.INPUT, path: inputData?.path, mediaKind: event.target.value as WorkflowMediaKind },
              })
            }
          >
            {(['unknown', 'video', 'audio', 'image'] as WorkflowMediaKind[]).map((mediaKind) => (
              <MenuItem key={mediaKind} value={mediaKind}>
                {t(`workflows.mediaKind.${mediaKind}`)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      <Button
        data-testid="workflow-delete-node"
        size="small"
        variant="outlined"
        color="error"
        startIcon={<FontAwesomeIcon icon={faTrash} />}
        onClick={() => removeNode(node.id)}
      >
        {t('workflows.deleteNode')}
      </Button>
    </>,
  );
}
