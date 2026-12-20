/**
 * @fileoverview Demux node properties for the Workflows inspector.
 *
 * Mirrors the Demux page (`src/renderer/pages/Demux.tsx`): the stream
 * selection, the per-kind targets (video/audio/subtitle), channel splitting,
 * and the shared video-filter chain.
 */

import { useTranslation } from 'react-i18next';
import { FormControl, FormControlLabel, MenuItem, Select, Switch, Typography } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { DEMUX_CHANNEL_SPLIT_FILTER } from '../../../../shared/transcoder-constants';
import { VideoFiltersSection } from '../../VideoFiltersSection';
import { InspectorField, InspectorFieldFull } from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import WorkflowStreamPicker from './WorkflowStreamPicker';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';

/** Target-encoder options for the video kind. */
const VIDEO_TARGETS = ['copy', 'mkv', 'mp4'] as const;

/** Target-encoder options for the audio kind. */
const AUDIO_TARGETS = ['copy', 'mp3', 'm4a', 'flac', 'wav'] as const;

/** Target-format options for the subtitle kind. */
const SUBTITLE_TARGETS = ['copy', 'srt', 'ass'] as const;

/** Renders the Demux node properties. */
export default function WorkflowDemuxFields({ options, updateOption }: WorkflowNodeOptionFieldsProps) {
  const { t } = useTranslation();
  const videoTarget = options.videoCodec ?? 'copy';
  const audioTarget = options.audioCodec ?? 'copy';
  const subtitleTarget = options.subtitleCodec ?? 'copy';
  const splitChannels = (options.audioFilters ?? []).length > 0 || (options.demuxSplitChannels ?? []).length > 0;
  const reencodesVideo = videoTarget !== 'copy';

  /** Writes the streams whose channels are split, keeping the split filter in sync. */
  const writeSplitStreams = (specs: string[]) => {
    updateOption('demuxSplitChannels', specs.length > 0 ? specs : undefined);
    updateOption('audioFilters', specs.length > 0 ? [DEMUX_CHANNEL_SPLIT_FILTER] : undefined);
  };

  /**
   * Split control shown when the source file cannot be probed and the streams
   * table (with its per-stream split column) is not available.
   */
  const splitFallback = (
    <>
      <FormControlLabel
        control={
          <Switch
            checked={splitChannels}
            onChange={(event) => {
              const enabled = event.target.checked;
              const audioSpecs = (options.map ?? []).filter((spec) => spec.includes(':a'));
              updateOption('demuxSplitChannels', enabled && audioSpecs.length > 0 ? audioSpecs : undefined);
              updateOption('audioFilters', enabled ? [DEMUX_CHANNEL_SPLIT_FILTER] : undefined);
            }}
          />
        }
        label={t('demux.splitChannels')}
      />
      <Typography variant="caption" color="text.secondary">
        {t('demux.splitChannelsHint')}
      </Typography>
    </>
  );

  const applyTarget = (target: 'video' | 'audio' | 'subtitle', value: string) => {
    if (target === 'video') {
      updateOption('videoCodec', value === 'copy' ? undefined : value);
    } else if (target === 'audio') {
      updateOption('audioCodec', value === 'copy' ? undefined : value);
    } else {
      updateOption('subtitleCodec', value === 'copy' ? undefined : value);
    }
  };

  return (
    <>
      <WorkflowStreamPicker
        value={options.map}
        onChange={(specs) => updateOption('map', specs)}
        label={t('demux.streams')}
        hint={t('demux.streamsHint')}
        fieldId="workflow-map"
        splitValues={options.demuxSplitChannels ?? []}
        onSplitChange={writeSplitStreams}
        fallbackContent={splitFallback}
      />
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
        <Typography variant="caption" color="text.secondary">
          {t('demux.videoContainerHint')}
        </Typography>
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
        <Typography variant="caption" color="text.secondary">
          {t('demux.audioCodecHint')}
        </Typography>
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-subtitle-target">{t('demux.subtitleFormat')}</FieldLabel>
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
        <Typography variant="caption" color="text.secondary">
          {t('demux.subtitleFormatHint')}
        </Typography>
      </InspectorField>
      {reencodesVideo && (
        <InspectorFieldFull>
          <FieldLabel>{t('demux.filtersTitle')}</FieldLabel>
          <VideoFiltersSection
            filterEntries={options.videoFilters ?? []}
            disabled={false}
            onChange={(entries) => updateOption('videoFilters', entries)}
          />
          <Typography variant="caption" color="text.secondary">
            {t('demux.filtersHint')}
          </Typography>
        </InspectorFieldFull>
      )}
    </>
  );
}
