/**
 * @fileoverview Demux node properties for the Workflows inspector.
 *
 * Mirrors the Demux page (`src/renderer/pages/Demux.tsx`): the stream
 * selection, the per-kind targets (video/audio/subtitle), channel splitting,
 * and the shared video-filter chain.
 */

import { useTranslation } from 'react-i18next';
import { FormControl, FormControlLabel, MenuItem, Select, Switch, TextField } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { VideoFiltersSection } from '../../VideoFiltersSection';
import { InspectorField, InspectorFieldFull } from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';

/** Target-encoder options for the video kind. */
const VIDEO_TARGETS = ['copy', 'mkv', 'mp4'] as const;

/** Target-encoder options for the audio kind. */
const AUDIO_TARGETS = ['copy', 'mp3', 'm4a', 'flac', 'wav'] as const;

/** Target-format options for the subtitle kind. */
const SUBTITLE_TARGETS = ['copy', 'srt', 'ass'] as const;

/** Channel-split filter applied when "split channels" is enabled. */
const CHANNEL_SPLIT_FILTER = 'pan=mono|c0=c0';

/** Renders the Demux node properties. */
export default function WorkflowDemuxFields({ options, updateOption }: WorkflowNodeOptionFieldsProps) {
  const { t } = useTranslation();
  const videoTarget = options.videoCodec ?? 'copy';
  const audioTarget = options.audioCodec ?? 'copy';
  const subtitleTarget = options.subtitleCodec ?? 'copy';
  const splitChannels = (options.audioFilters ?? []).length > 0;

  const applyTarget = (target: 'video' | 'audio' | 'subtitle', value: string) => {
    const nextVideo = target === 'video' ? value : videoTarget;
    const nextAudio = target === 'audio' ? value : audioTarget;
    const nextSubtitle = target === 'subtitle' ? value : subtitleTarget;
    if (target === 'video') {
      updateOption('videoCodec', value === 'copy' ? undefined : value);
    } else if (target === 'audio') {
      updateOption('audioCodec', value === 'copy' ? undefined : value);
    } else {
      updateOption('subtitleCodec', value === 'copy' ? undefined : value);
    }
    updateOption('copy', nextVideo === 'copy' && nextAudio === 'copy' && nextSubtitle === 'copy');
  };

  return (
    <>
      <InspectorFieldFull>
        <FieldLabel htmlFor="workflow-map">{t('workflows.fields.map')}</FieldLabel>
        <TextField
          id="workflow-map"
          data-testid="workflow-map"
          size="small"
          fullWidth
          multiline
          minRows={2}
          value={(options.map ?? []).join('\n')}
          onChange={(event) =>
            updateOption(
              'map',
              event.target.value
                .split('\n')
                .map((entry) => entry.trim())
                .filter((entry) => entry.length > 0),
            )
          }
        />
      </InspectorFieldFull>
      <InspectorField>
        <FieldLabel htmlFor="workflow-video-target">{t('demux.videoContainer')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-video-target"
            data-testid="workflow-video-target"
            value={videoTarget}
            onChange={(event: SelectChangeEvent) => applyTarget('video', event.target.value)}
          >
            {VIDEO_TARGETS.map((target) => (
              <MenuItem key={target} value={target}>
                {target === 'copy' ? t('demux.copyOption') : `.${target}`}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-audio-target">{t('demux.audioCodec')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-audio-target"
            data-testid="workflow-audio-target"
            value={audioTarget}
            onChange={(event: SelectChangeEvent) => applyTarget('audio', event.target.value)}
          >
            {AUDIO_TARGETS.map((target) => (
              <MenuItem key={target} value={target}>
                {target === 'copy' ? t('demux.copyOption') : target}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-subtitle-target">{t('workflows.fields.subtitleCodec')}</FieldLabel>
        <FormControl size="small" fullWidth>
          <Select
            id="workflow-subtitle-target"
            data-testid="workflow-subtitle-target"
            value={subtitleTarget}
            onChange={(event: SelectChangeEvent) => applyTarget('subtitle', event.target.value)}
          >
            {SUBTITLE_TARGETS.map((target) => (
              <MenuItem key={target} value={target}>
                {target === 'copy' ? t('demux.copyOption') : target}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </InspectorField>
      <InspectorField>
        <FormControlLabel
          control={
            <Switch
              checked={splitChannels}
              onChange={(event) => updateOption('audioFilters', event.target.checked ? [CHANNEL_SPLIT_FILTER] : undefined)}
            />
          }
          label={t('demux.splitChannels')}
        />
      </InspectorField>
      <InspectorFieldFull>
        <FieldLabel>{t('workflows.fields.videoFilters')}</FieldLabel>
        <VideoFiltersSection
          filterEntries={options.videoFilters ?? []}
          disabled={videoTarget === 'copy'}
          onChange={(entries) => updateOption('videoFilters', entries)}
        />
      </InspectorFieldFull>
    </>
  );
}
