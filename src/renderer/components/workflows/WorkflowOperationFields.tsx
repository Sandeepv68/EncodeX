/**
 * @fileoverview Operation-specific fields for the Workflows inspector.
 *
 * Renders the shared backend picker plus the property form that matches the
 * node kind, reusing the settings of the matching standalone page:
 *  - transcode      -> Convert page
 *  - extractAudio   -> Extract Audio page
 *  - cut            -> Cut Video page
 *  - remux          -> Remux page
 *  - demux          -> Demux page
 *  - compressImage  -> Compress Image page
 */

import { useTranslation } from 'react-i18next';
import { FormControl, MenuItem, Select } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import type { ConversionOptions } from '../../../shared/types';
import type { WorkflowBackend, OperationNodeData } from '../../../shared/workflows/types';
import { WORKFLOW_BACKENDS } from '../../../shared/workflows/defaults';
import { useWorkflowStore } from '../../stores/workflowStore';
import { InspectorField } from '../../styles/Workflows.styles';
import { FieldLabel } from '../../styles/form.styles';
import WorkflowTranscodeFields from './fields/WorkflowTranscodeFields';
import WorkflowExtractAudioFields from './fields/WorkflowExtractAudioFields';
import WorkflowCutFields from './fields/WorkflowCutFields';
import WorkflowRemuxFields from './fields/WorkflowRemuxFields';
import WorkflowDemuxFields from './fields/WorkflowDemuxFields';
import WorkflowCompressImageFields from './fields/WorkflowCompressImageFields';
import type { WorkflowOperationFieldsProps } from './Workflow.types';

/** Renders editable settings shared by executable operation nodes. */
export default function WorkflowOperationFields({ node, defaultBackend }: WorkflowOperationFieldsProps) {
  const { t } = useTranslation();
  const updateNode = useWorkflowStore((state) => state.updateNode);
  const backendStatus = useWorkflowStore((state) => state.backendStatus);
  const data = node.data as OperationNodeData;
  const currentBackend = data.backend ?? defaultBackend;
  const visibleBackends = WORKFLOW_BACKENDS.filter((backend) => backendStatus[backend] || backend === currentBackend);

  const updateOption = <K extends keyof ConversionOptions>(key: K, value: ConversionOptions[K]) => {
    // The latest node data is read from the store instead of the render-time
    // props, so a handler that writes two options does not let the second
    // write drop the first one.
    const current = useWorkflowStore.getState().activeDefinition?.graph.nodes.find((entry) => entry.id === node.id);
    const currentData = (current?.data ?? data) as OperationNodeData;
    updateNode(node.id, { data: { ...currentData, options: { ...currentData.options, [key]: value } } });
  };

  const renderKindFields = () => {
    switch (data.kind) {
      case 'transcode':
        return <WorkflowTranscodeFields options={data.options} updateOption={updateOption} />;
      case 'extractAudio':
        return <WorkflowExtractAudioFields options={data.options} updateOption={updateOption} />;
      case 'cut':
        return <WorkflowCutFields options={data.options} updateOption={updateOption} />;
      case 'remux':
        return <WorkflowRemuxFields options={data.options} updateOption={updateOption} />;
      case 'demux':
        return <WorkflowDemuxFields options={data.options} updateOption={updateOption} />;
      case 'compressImage':
        return <WorkflowCompressImageFields options={data.options} updateOption={updateOption} />;
      default:
        return null;
    }
  };

  return (
    <>
      <InspectorField>
        <FieldLabel htmlFor="workflow-backend-select">{t('workflows.fields.backend')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-backend-select"
            data-testid="workflow-backend"
            value={currentBackend}
            onChange={(event: SelectChangeEvent) =>
              updateNode(node.id, { data: { ...data, backend: event.target.value as WorkflowBackend } })
            }
          >
            {visibleBackends.map((backend) => (
              <MenuItem key={backend} value={backend} disabled={!backendStatus[backend]}>
                {backend}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
      {renderKindFields()}
    </>
  );
}
