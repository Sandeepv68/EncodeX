/**
 * @fileoverview Transcode node properties for the Workflows inspector.
 *
 * Mirrors the Convert page (`src/renderer/pages/Convert.tsx`): lossless copy,
 * hardware acceleration, video/audio codec pickers, bitrates, quality, scale,
 * pixel format, rotation/mirror, and the shared video-filter chain.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FormControl, FormControlLabel, MenuItem, Select, Switch, TextField } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { BITRATE_OPTIONS, SCALE_OPTIONS, VIDEO_BITRATE_OPTIONS } from '../../../../shared/media-options';
import { ROTATION_VALUES } from '../../../../shared/transcoder-constants';
import type { ConversionProfile } from '../../../../shared/types';
import CodecSelect from '../../CodecSelect';
import GroupedSelect from '../../GroupedSelect';
import ProfileSelector from '../../ProfileSelector';
import ProfileEditorDialog from '../../ProfileEditorDialog';
import { VideoFiltersSection } from '../../VideoFiltersSection';
import { pixelFormatOptions, pixelGroupIcons } from '../../../utils/encoding-option-utils';
import { InspectorField, InspectorFieldFull } from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';

/** Renders the Transcode node properties. */
export default function WorkflowTranscodeFields({ options, updateOption }: WorkflowNodeOptionFieldsProps) {
  const { t } = useTranslation();
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const copyEnabled = options.copy ?? false;

  const applyProfile = (profile: ConversionProfile) => {
    if (profile.videoCodec) updateOption('videoCodec', profile.videoCodec);
    if (profile.audioCodec) updateOption('audioCodec', profile.audioCodec);
    if (profile.videoBitrate) updateOption('videoBitrate', profile.videoBitrate);
    if (profile.audioBitrate) updateOption('audioBitrate', profile.audioBitrate);
    if (profile.crf !== undefined) updateOption('qscale', profile.crf);
    if (profile.scale) updateOption('scale', profile.scale);
    if (profile.pixelFormat) updateOption('pixelFormat', profile.pixelFormat);
  };

  return (
    <>
      <InspectorField>
        <FieldLabel>{t('profiles.label')}</FieldLabel>
        <ProfileSelector
          onCreateNew={() => setProfileEditorOpen(true)}
          onApplyProfile={applyProfile}
          testId="workflow-profile-selector"
        />
        <ProfileEditorDialog open={profileEditorOpen} onClose={() => setProfileEditorOpen(false)} />
      </InspectorField>
      <InspectorField>
        <FormControlLabel
          control={<Switch checked={copyEnabled} onChange={(event) => updateOption('copy', event.target.checked)} />}
          label={t('workflows.fields.copy')}
        />
      </InspectorField>
      <InspectorField>
        <FormControlLabel
          control={
            <Switch
              checked={options.hardwareAcceleration ?? false}
              onChange={(event) => updateOption('hardwareAcceleration', event.target.checked)}
            />
          }
          label={t('workflows.fields.hardwareAcceleration')}
        />
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-hwaccel-mode">{t('workflows.fields.hwaccelMode')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-hwaccel-mode"
            data-testid="workflow-hwaccel-mode"
            value={options.hwaccelMode ?? 'auto'}
            onChange={(event: SelectChangeEvent) => updateOption('hwaccelMode', event.target.value as 'auto' | 'encode')}
          >
            <MenuItem value="auto">{t('settings.hwaccelModeAuto')}</MenuItem>
            <MenuItem value="encode">{t('settings.hwaccelModeEncode')}</MenuItem>
          </Select>
        </FormControl>
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-video-codec">{t('workflows.fields.videoCodec')}</FieldLabel>
        <CodecSelect
          id="workflow-video-codec"
          testId="workflow-video-codec"
          type="video"
          value={options.videoCodec ?? ''}
          onChange={(codec) => updateOption('videoCodec', codec)}
        />
      </InspectorField>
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
        <FieldLabel htmlFor="workflow-video-bitrate">{t('workflows.fields.videoBitrate')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-video-bitrate"
            data-testid="workflow-video-bitrate"
            value={options.videoBitrate ?? ''}
            onChange={(event: SelectChangeEvent) => updateOption('videoBitrate', event.target.value || undefined)}
          >
            {VIDEO_BITRATE_OPTIONS.map((bitrate) => (
              <MenuItem key={bitrate} value={bitrate}>
                {bitrate || t('status.none')}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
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
      <InspectorField>
        <FieldLabel htmlFor="workflow-qscale">{t('workflows.fields.qscale')}</FieldLabel>
        <TextField
          id="workflow-qscale"
          data-testid="workflow-qscale"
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
                {scale || t('status.none')}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-pixel-format">{t('workflows.fields.pixelFormat')}</FieldLabel>
        <GroupedSelect
          id="workflow-pixel-format"
          testId="workflow-pixel-format"
          ariaLabel={t('workflows.fields.pixelFormat')}
          value={options.pixelFormat ?? ''}
          onChange={(value) => updateOption('pixelFormat', value || undefined)}
          options={pixelFormatOptions}
          groupIcons={pixelGroupIcons}
        />
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-rotation">{t('workflows.fields.rotate')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-rotation"
            data-testid="workflow-rotation"
            value={options.rotate ?? ''}
            onChange={(event: SelectChangeEvent) =>
              updateOption('rotate', (event.target.value || undefined) as '90' | '180' | '270' | undefined)
            }
          >
            {ROTATION_VALUES.map((rotation) => (
              <MenuItem key={rotation} value={rotation}>
                {rotation ? t('convert.rotationDegrees', { degrees: rotation }) : t('status.none')}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
      <InspectorField>
        <FormControlLabel
          control={
            <Switch
              checked={options.flipH ?? false}
              disabled={copyEnabled}
              onChange={(event) => updateOption('flipH', event.target.checked)}
            />
          }
          label={t('workflows.fields.flipH')}
        />
      </InspectorField>
      <InspectorField>
        <FormControlLabel
          control={
            <Switch
              checked={options.flipV ?? false}
              disabled={copyEnabled}
              onChange={(event) => updateOption('flipV', event.target.checked)}
            />
          }
          label={t('workflows.fields.flipV')}
        />
      </InspectorField>
      <InspectorFieldFull>
        <FieldLabel>{t('workflows.fields.videoFilters')}</FieldLabel>
        <VideoFiltersSection
          filterEntries={options.videoFilters ?? []}
          disabled={copyEnabled}
          onChange={(entries) => updateOption('videoFilters', entries)}
        />
      </InspectorFieldFull>
    </>
  );
}
