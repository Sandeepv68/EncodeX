/**
 * @fileoverview Compress Image node properties for the Workflows inspector.
 *
 * Mirrors the Compress Image page (`src/renderer/pages/ImageCompress.tsx`):
 * the output format, the quality (qscale), the scale preset, and the
 * keep-aspect-ratio switch.
 */

import { useTranslation } from 'react-i18next';
import { FormControl, FormControlLabel, MenuItem, Select, Switch, TextField } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { IMAGE_CODEC_MAP, IMAGE_FORMATS, SCALE_OPTIONS } from '../../../../shared/media-options';
import { InspectorField } from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';

/** Renders the Compress Image node properties. */
export default function WorkflowCompressImageFields({ options, updateOption }: WorkflowNodeOptionFieldsProps) {
  const { t } = useTranslation();
  const format = IMAGE_FORMATS.find((entry) => IMAGE_CODEC_MAP[entry.value] === options.videoCodec)?.value ?? IMAGE_FORMATS[0].value;

  return (
    <>
      <InspectorField>
        <FieldLabel htmlFor="workflow-output-format">{t('imageCompress.outputFormat')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-output-format"
            data-testid="workflow-output-format"
            value={format}
            onChange={(event: SelectChangeEvent) => updateOption('videoCodec', IMAGE_CODEC_MAP[event.target.value])}
          >
            {IMAGE_FORMATS.map((entry) => (
              <MenuItem key={entry.value} value={entry.value}>
                {entry.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-quality">{t('workflows.fields.qscale')}</FieldLabel>
        <TextField
          id="workflow-quality"
          data-testid="workflow-quality"
          size="small"
          fullWidth
          type="number"
          slotProps={{ htmlInput: { min: 1, max: 31 } }}
          value={options.qscale ?? ''}
          onChange={(event) => updateOption('qscale', event.target.value === '' ? undefined : Number(event.target.value))}
        />
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-scale">{t('workflows.fields.scale')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-scale"
            data-testid="workflow-scale"
            value={options.scale ?? ''}
            onChange={(event: SelectChangeEvent) => updateOption('scale', event.target.value || undefined)}
          >
            {SCALE_OPTIONS.map((scale) => (
              <MenuItem key={scale} value={scale}>
                {scale || t('imageCompress.noScale')}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
      <InspectorField>
        <FormControlLabel
          control={
            <Switch
              checked={options.keepAspectRatio ?? false}
              onChange={(event) => updateOption('keepAspectRatio', event.target.checked)}
            />
          }
          label={t('workflows.fields.keepAspectRatio')}
        />
      </InspectorField>
    </>
  );
}
