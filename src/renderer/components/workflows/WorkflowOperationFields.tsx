/** Operation-specific fields for the Workflows inspector. */

import { useTranslation } from 'react-i18next';
import { FormControl, FormControlLabel, InputLabel, MenuItem, Select, Switch, TextField } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import type { ConversionOptions } from '../../../shared/types';
import type { WorkflowBackend, OperationNodeData } from '../../../shared/workflows/types';
import { WORKFLOW_BACKENDS } from '../../../shared/workflows/defaults';
import { useWorkflowStore } from '../../stores/workflowStore';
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
    updateNode(node.id, { data: { ...data, options: { ...data.options, [key]: value } } });
  };

  return (
    <>
      <FormControl size="small" fullWidth>
        <InputLabel id="workflow-backend-label">{t('workflows.fields.backend')}</InputLabel>
        <Select
          data-testid="workflow-backend"
          labelId="workflow-backend-label"
          label={t('workflows.fields.backend')}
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
      <TextField
        size="small"
        label={t('workflows.fields.videoCodec')}
        value={data.options.videoCodec ?? ''}
        onChange={(event) => updateOption('videoCodec', event.target.value)}
      />
      <TextField
        size="small"
        label={t('workflows.fields.audioCodec')}
        value={data.options.audioCodec ?? ''}
        onChange={(event) => updateOption('audioCodec', event.target.value)}
      />
      <TextField
        size="small"
        label={t('workflows.fields.startTime')}
        value={data.options.startTime ?? ''}
        onChange={(event) => updateOption('startTime', event.target.value)}
      />
      <TextField
        size="small"
        label={t('workflows.fields.endTime')}
        value={data.options.endTime ?? ''}
        onChange={(event) => updateOption('endTime', event.target.value)}
      />
      <FormControlLabel
        control={<Switch checked={data.options.copy ?? false} onChange={(event) => updateOption('copy', event.target.checked)} />}
        label={t('workflows.fields.copy')}
      />
    </>
  );
}
