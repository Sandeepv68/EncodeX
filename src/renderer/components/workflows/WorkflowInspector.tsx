/** Inspector for the selected node on the Workflows canvas. */

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FormControl, MenuItem, Select, TextField } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTrash } from '@fortawesome/free-solid-svg-icons';
import type { WorkflowMediaKind } from '../../../shared/workflows/types';
import { WORKFLOW_BACKENDS } from '../../../shared/workflows/defaults';
import { WORKFLOW_KIND } from '../../../shared/workflows/types';
import { outputNodeData } from '../../../shared/workflows/output';
import { useWorkflowStore } from '../../stores/workflowStore';
import {
  EditorPanel,
  InspectorField,
  InspectorFieldsRow,
  InspectorPathBrowseButton,
  InspectorPathField,
  InspectorPathRow,
  InspectorSectionHint,
  PanelHint,
} from '../../styles/Workflows.styles';
import { FieldLabel } from '../../styles/form.styles';
import WorkflowOperationFields from './WorkflowOperationFields';
import type { WorkflowInspectorProps } from './Workflow.types';

/** Edits the label and payload of the selected node. */
export default function WorkflowInspector({ embedded = false, onBrowseInput, onBrowseOutput }: WorkflowInspectorProps) {
  const { t } = useTranslation();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const updateNode = useWorkflowStore((state) => state.updateNode);
  const removeNode = useWorkflowStore((state) => state.removeNode);
  const node = activeDefinition?.graph.nodes.find((item) => item.id === selectedNodeId);

  const renderPanel = (content: ReactNode) =>
    embedded ? (
      <>{content}</>
    ) : (
      <EditorPanel role="complementary" aria-label={t('workflows.inspectorLabel')}>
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
      <InspectorSectionHint>{t(`workflows.node.${node.kind}`)}</InspectorSectionHint>
      <InspectorFieldsRow>
        <InspectorField>
          <FieldLabel htmlFor="workflow-node-label">{t('workflows.fields.label')}</FieldLabel>
          <TextField
            id="workflow-node-label"
            data-testid="workflow-node-label"
            size="small"
            fullWidth
            value={node.label}
            onChange={(event) => updateNode(node.id, { label: event.target.value })}
          />
        </InspectorField>

        {node.data.kind === WORKFLOW_KIND.INPUT && (
          <InspectorField>
            <FieldLabel htmlFor="workflow-input-path">{t('workflows.fields.inputPath')}</FieldLabel>
            <InspectorPathRow>
              <InspectorPathField>
                <TextField
                  id="workflow-input-path"
                  data-testid="workflow-input-path"
                  size="small"
                  fullWidth
                  value={inputData?.path ?? ''}
                  onChange={(event) => updateNode(node.id, { data: { kind: WORKFLOW_KIND.INPUT, path: event.target.value } })}
                />
              </InspectorPathField>
              <InspectorPathBrowseButton
                data-testid="workflow-browse-input"
                size="small"
                variant="outlined"
                onClick={() => void onBrowseInput?.(node.id)}
              >
                {t('workflows.browse')}
              </InspectorPathBrowseButton>
            </InspectorPathRow>
          </InspectorField>
        )}

        {node.data.kind === WORKFLOW_KIND.OUTPUT && (
          <>
            <InspectorField>
              <FieldLabel htmlFor="workflow-output-path">{t('workflows.fields.outputPath')}</FieldLabel>
              <InspectorPathRow>
                <InspectorPathField>
                  <TextField
                    id="workflow-output-path"
                    data-testid="workflow-output-path"
                    size="small"
                    fullWidth
                    value={outputData?.path ?? ''}
                    onChange={(event) => updateNode(node.id, { data: outputNodeData(event.target.value, outputData?.extension) })}
                  />
                </InspectorPathField>
                <InspectorPathBrowseButton
                  data-testid="workflow-browse-output"
                  size="small"
                  variant="outlined"
                  onClick={() => void onBrowseOutput?.(node.id)}
                >
                  {t('workflows.browse')}
                </InspectorPathBrowseButton>
              </InspectorPathRow>
            </InspectorField>
            <InspectorField>
              <FieldLabel htmlFor="workflow-output-extension">{t('workflows.fields.extension')}</FieldLabel>
              <TextField
                id="workflow-output-extension"
                data-testid="workflow-output-extension"
                size="small"
                fullWidth
                value={outputData?.extension ?? ''}
                onChange={(event) =>
                  updateNode(node.id, { data: { kind: WORKFLOW_KIND.OUTPUT, path: outputData?.path ?? '', extension: event.target.value } })
                }
              />
            </InspectorField>
          </>
        )}

        {node.data.kind === WORKFLOW_KIND.INPUT && (
          <InspectorField>
            <FieldLabel htmlFor="workflow-media-kind">{t('workflows.fields.mediaKind')}</FieldLabel>
            <FormControl size="small" fullWidth>
              <Select
                id="workflow-media-kind"
                data-testid="workflow-media-kind"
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
          </InspectorField>
        )}

        {node.data.kind !== WORKFLOW_KIND.INPUT && node.data.kind !== WORKFLOW_KIND.OUTPUT && (
          <WorkflowOperationFields node={node} defaultBackend={activeDefinition?.settings.defaultBackend ?? WORKFLOW_BACKENDS[0]} />
        )}

        <InspectorField>
          <FieldLabel>{'\u00a0'}</FieldLabel>
          <Button
            data-testid="workflow-delete-node"
            size="small"
            variant="outlined"
            color="error"
            fullWidth
            startIcon={<FontAwesomeIcon icon={faTrash} />}
            onClick={() => removeNode(node.id)}
          >
            {t('workflows.deleteNode')}
          </Button>
        </InspectorField>
      </InspectorFieldsRow>
    </>,
  );
}
