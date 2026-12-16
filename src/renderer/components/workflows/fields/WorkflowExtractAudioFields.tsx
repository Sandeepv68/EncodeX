/**
 * @fileoverview Extract Audio node properties for the Workflows inspector.
 *
 * Mirrors the Extract Audio page (`src/renderer/pages/AudioExtract.tsx`): the
 * audio codec picker and the audio bitrate preset list.
 */

import { useTranslation } from 'react-i18next';
import { FormControl, MenuItem, Select } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { BITRATE_OPTIONS } from '../../../../shared/media-options';
import CodecSelect from '../../CodecSelect';
import { InspectorField } from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';

/** Renders the Extract Audio node properties. */
export default function WorkflowExtractAudioFields({ options, updateOption }: WorkflowNodeOptionFieldsProps) {
  const { t } = useTranslation();

  return (
    <>
      <InspectorField>
        <FieldLabel htmlFor="workflow-audio-codec">{t('workflows.fields.audioCodec')}</FieldLabel>
        <CodecSelect
          id="workflow-audio-codec"
          testId="workflow-audio-codec"
          type="audio"
          value={options.audioCodec ?? ''}
          onChange={(codec) => updateOption('audioCodec', codec)}
        />
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-audio-bitrate">{t('workflows.fields.audioBitrate')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-audio-bitrate"
            data-testid="workflow-audio-bitrate"
            value={options.audioBitrate ?? ''}
            onChange={(event: SelectChangeEvent) => updateOption('audioBitrate', event.target.value || undefined)}
          >
            <MenuItem value="">{t('status.none')}</MenuItem>
            {BITRATE_OPTIONS.map((bitrate) => (
              <MenuItem key={bitrate} value={bitrate}>
                {bitrate}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
    </>
  );
}
