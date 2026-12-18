/**
 * @fileoverview Cut node properties for the Workflows inspector.
 *
 * Mirrors the Cut Video page (`src/renderer/pages/VideoCut.tsx`): the trim
 * start/end times, the "use duration instead of end time" switch, and the
 * "include audio" toggle from the timeline.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormControlLabel, FormHelperText, Switch } from '@mui/material';
import TimeField from '../../TimeField';
import { InspectorField } from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';

/** Renders the Cut node properties. */
export default function WorkflowCutFields({ options, updateOption }: WorkflowNodeOptionFieldsProps) {
  const { t } = useTranslation();
  const [useDuration, setUseDuration] = useState(Boolean(options.duration));

  return (
    <>
      <InspectorField>
        <TimeField
          label={t('workflows.fields.startTime')}
          hint={t('videoCut.startTimeHint')}
          formatHint={t('videoCut.timeFormatHint')}
          placeholder={t('videoCut.placeholderStart')}
          testId="workflow-start-time"
          value={options.startTime ?? ''}
          onChange={(value) => updateOption('startTime', value || undefined)}
        />
      </InspectorField>
      <InspectorField>
        <FieldLabel>&nbsp;</FieldLabel>
        <FormControlLabel
          control={
            <Switch
              checked={useDuration}
              onChange={(event) => {
                setUseDuration(event.target.checked);
                if (event.target.checked) {
                  updateOption('endTime', undefined);
                } else {
                  updateOption('duration', undefined);
                }
              }}
            />
          }
          label={t('videoCut.useDuration')}
        />
        <FormHelperText>{'\u00a0'}</FormHelperText>
      </InspectorField>
      {useDuration ? (
        <InspectorField>
          <TimeField
            label={t('workflows.fields.duration')}
            hint={t('videoCut.durationHint')}
            formatHint={t('videoCut.timeFormatHint')}
            placeholder={t('videoCut.placeholderDuration')}
            testId="workflow-duration"
            value={options.duration ?? ''}
            onChange={(value) => updateOption('duration', value || undefined)}
          />
        </InspectorField>
      ) : (
        <InspectorField>
          <TimeField
            label={t('workflows.fields.endTime')}
            hint={t('videoCut.endTimeHint')}
            formatHint={t('videoCut.timeFormatHint')}
            placeholder={t('videoCut.placeholderEnd')}
            testId="workflow-end-time"
            value={options.endTime ?? ''}
            onChange={(value) => updateOption('endTime', value || undefined)}
          />
        </InspectorField>
      )}
      <InspectorField>
        <FieldLabel>&nbsp;</FieldLabel>
        <FormControlLabel
          control={<Switch checked={options.audio !== false} onChange={(event) => updateOption('audio', event.target.checked)} />}
          label={t('workflows.fields.includeAudio')}
        />
        <FormHelperText>{'\u00a0'}</FormHelperText>
      </InspectorField>
    </>
  );
}
