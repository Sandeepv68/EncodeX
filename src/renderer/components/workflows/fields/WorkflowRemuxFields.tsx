/**
 * @fileoverview Remux node properties for the Workflows inspector.
 *
 * Mirrors the Remux page (`src/renderer/pages/Remux.tsx`): source stream
 * selection (`-map` specs), added subtitle/audio tracks, cover art, chapter
 * handling, primary audio delay, and the shared video-filter chain.
 */

import { useTranslation } from 'react-i18next';
import { Button, FormControlLabel, MenuItem, Switch, TextField, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import type { RemuxInput } from '../../../../shared/types';
import { WORKFLOW_KIND } from '../../../../shared/workflows/types';
import { getExtension, isContainerCompatibleWithChapters, isContainerCompatibleWithCover } from '../../../../shared/codec-containers';
import { SUBTITLE_CODEC_CONTAINERS } from '../../../../shared/transcoder-constants';
import { AUDIO_EXTENSIONS, SUBTITLE_EXTENSIONS } from '../../../../shared/file-extensions';
import { useWorkflowStore } from '../../../stores/workflowStore';
import { VideoFiltersSection } from '../../VideoFiltersSection';
import {
  InspectorAddTrackButton,
  InspectorField,
  InspectorFieldFull,
  InspectorFlexColumn,
  InspectorFlexRow,
} from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import WorkflowStreamPicker from './WorkflowStreamPicker';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';
import type { TrackKind } from './WorkflowRemuxFields.types';

/** Containers that store cover art as an attached stream instead of a disposition. */
const ATTACHMENT_CONTAINERS = ['mkv', 'webm'];

/** Default subtitle codec when no container-specific guidance exists. */
const DEFAULT_SUBTITLE_CODEC = 'subrip';

/**
 * Classifies an embedded input as a subtitle or an audio track by its file
 * extension, falling back to the target codec while the path is still empty.
 * @param {RemuxInput} entry - The embedded input.
 * @returns {TrackKind} The kind of track the input carries.
 */
function trackKindOf(entry: RemuxInput): TrackKind {
  const extension = getExtension(entry.path);
  if ((SUBTITLE_EXTENSIONS as readonly string[]).includes(extension)) return 'subtitle';
  if ((AUDIO_EXTENSIONS as readonly string[]).includes(extension)) return 'audio';
  const codec = (entry.codec ?? '').toLowerCase();
  return codec === 'copy' ? 'audio' : 'subtitle';
}

/** Renders the Remux node properties. */
export default function WorkflowRemuxFields({ options, updateOption }: WorkflowNodeOptionFieldsProps) {
  const { t } = useTranslation();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const outputNode = activeDefinition?.graph.nodes.find((item) => item.data.kind === WORKFLOW_KIND.OUTPUT);
  const outputExtension =
    outputNode?.data.kind === WORKFLOW_KIND.OUTPUT ? (outputNode.data.extension ?? '').toLowerCase().replace(/^\./, '') : '';
  const additionalInputs = options.additionalInputs ?? [];
  const tracks = additionalInputs.filter((entry) => !entry.attachment && entry.disposition !== 'attached_pic');
  const coverArt = additionalInputs.find((entry) => entry.attachment || entry.disposition === 'attached_pic');
  const subtitleTracks = tracks.map((entry, index) => ({ entry, index })).filter(({ entry }) => trackKindOf(entry) === 'subtitle');
  const audioTracks = tracks.map((entry, index) => ({ entry, index })).filter(({ entry }) => trackKindOf(entry) === 'audio');
  const subtitleCodecs = [...(SUBTITLE_CODEC_CONTAINERS[outputExtension] ?? [DEFAULT_SUBTITLE_CODEC]), 'copy'].filter(
    (codec, index, all) => all.indexOf(codec) === index,
  );
  const thumbnailSupported = !outputExtension || isContainerCompatibleWithCover(outputExtension);
  const chaptersSupported = !outputExtension || isContainerCompatibleWithChapters(outputExtension);

  const setAdditionalInputs = (nextTracks: RemuxInput[], nextCoverArt?: RemuxInput) => {
    const mappedTracks = nextTracks.map((entry, index) => ({
      ...entry,
      map: entry.attachment ? [] : [`${index + 1}:0`],
    }));
    const all = nextCoverArt ? [...mappedTracks, nextCoverArt] : mappedTracks;
    updateOption('additionalInputs', all.length > 0 ? all : undefined);
  };

  const updateTrack = (index: number, patch: Partial<RemuxInput>) => {
    setAdditionalInputs(
      tracks.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
      coverArt,
    );
  };

  const removeTrack = (index: number) => {
    setAdditionalInputs(
      tracks.filter((_, i) => i !== index),
      coverArt,
    );
  };

  const addSubtitleTracks = async () => {
    if (!window.electronAPI?.selectFiles) return;
    const files = await window.electronAPI.selectFiles([{ name: 'Subtitle Files', extensions: [...SUBTITLE_EXTENSIONS] }]);
    if (!files || files.length === 0) return;
    const defaultCodec = SUBTITLE_CODEC_CONTAINERS[outputExtension]?.[0] ?? DEFAULT_SUBTITLE_CODEC;
    setAdditionalInputs([...tracks, ...files.map((path) => ({ path, map: [], codec: defaultCodec }))], coverArt);
  };

  const addAudioTracks = async () => {
    if (!window.electronAPI?.selectFiles) return;
    const files = await window.electronAPI.selectFiles([{ name: 'Audio Files', extensions: [...AUDIO_EXTENSIONS] }]);
    if (!files || files.length === 0) return;
    setAdditionalInputs([...tracks, ...files.map((path) => ({ path, map: [], codec: 'copy' }))], coverArt);
  };

  const setCoverArt = (path: string) => {
    if (!path) {
      setAdditionalInputs(tracks);
      return;
    }
    const entry: RemuxInput = ATTACHMENT_CONTAINERS.includes(outputExtension)
      ? { path, map: [], attachment: true }
      : { path, map: [], disposition: 'attached_pic' };
    setAdditionalInputs(tracks, entry);
  };

  return (
    <>
      <WorkflowStreamPicker
        value={options.map}
        onChange={(specs) => updateOption('map', specs)}
        label={t('remux.streams')}
        hint={t('remux.streamsHint')}
        fieldId="workflow-map"
      />

      <InspectorFieldFull data-testid="workflow-subtitles-field">
        <FieldLabel>{t('remux.subtitles')}</FieldLabel>
        <InspectorAddTrackButton
          size="small"
          variant="outlined"
          startIcon={<FontAwesomeIcon icon={faPlus} />}
          onClick={addSubtitleTracks}
          data-testid="workflow-add-subtitle"
        >
          {t('remux.addSubtitle')}
        </InspectorAddTrackButton>
        <InspectorFlexColumn>
          {subtitleTracks.map(({ entry, index }) => (
            <InspectorFlexRow key={`sub-${index}-${entry.path}`}>
              <TextField
                size="small"
                fullWidth
                placeholder={t('remux.subtitlesHint')}
                data-testid={`workflow-subtitle-path-${index}`}
                value={entry.path}
                onChange={(event) => updateTrack(index, { path: event.target.value })}
              />
              <TextField
                select
                size="small"
                data-testid={`workflow-subtitle-codec-${index}`}
                value={entry.codec ?? subtitleCodecs[0]}
                onChange={(event) => updateTrack(index, { codec: event.target.value })}
              >
                {subtitleCodecs.map((codec) => (
                  <MenuItem key={codec} value={codec}>
                    {codec}
                  </MenuItem>
                ))}
              </TextField>
              <Button size="small" color="error" data-testid={`workflow-subtitle-remove-${index}`} onClick={() => removeTrack(index)}>
                <FontAwesomeIcon icon={faTrashCan} />
              </Button>
            </InspectorFlexRow>
          ))}
        </InspectorFlexColumn>
      </InspectorFieldFull>

      <InspectorFieldFull data-testid="workflow-audio-tracks-field">
        <FieldLabel>{t('remux.audioTracks')}</FieldLabel>
        <InspectorAddTrackButton
          size="small"
          variant="outlined"
          startIcon={<FontAwesomeIcon icon={faPlus} />}
          onClick={addAudioTracks}
          data-testid="workflow-add-audio"
        >
          {t('remux.addAudioTrack')}
        </InspectorAddTrackButton>
        <InspectorFlexColumn>
          {audioTracks.map(({ entry, index }) => (
            <InspectorFlexRow key={`audio-${index}-${entry.path}`}>
              <TextField
                size="small"
                fullWidth
                placeholder={t('remux.audioTracksHint')}
                data-testid={`workflow-audio-path-${index}`}
                value={entry.path}
                onChange={(event) => updateTrack(index, { path: event.target.value })}
              />
              <TextField
                size="small"
                type="number"
                label={t('remux.addedTrackDelay')}
                data-testid={`workflow-audio-sync-${index}`}
                value={entry.syncOffsetSeconds ?? ''}
                onChange={(event) =>
                  updateTrack(index, {
                    syncOffsetSeconds: event.target.value === '' ? undefined : Number(event.target.value),
                  })
                }
              />
              <Button size="small" color="error" data-testid={`workflow-audio-remove-${index}`} onClick={() => removeTrack(index)}>
                <FontAwesomeIcon icon={faTrashCan} />
              </Button>
            </InspectorFlexRow>
          ))}
        </InspectorFlexColumn>
      </InspectorFieldFull>

      <InspectorField>
        <FieldLabel htmlFor="workflow-cover-art">{t('remux.thumbnail')}</FieldLabel>
        <TextField
          id="workflow-cover-art"
          data-testid="workflow-cover-art"
          size="small"
          fullWidth
          value={coverArt?.path ?? ''}
          onChange={(event) => setCoverArt(event.target.value)}
          helperText={!thumbnailSupported ? t('remux.thumbnailUnsupported', { container: outputExtension }) : t('remux.thumbnailHint')}
        />
      </InspectorField>

      <InspectorField>
        <FieldLabel>{'\u00a0'}</FieldLabel>
        <FormControlLabel
          control={
            <Switch
              checked={options.copyChapters ?? true}
              disabled={Boolean(options.chaptersFile)}
              onChange={(event) => updateOption('copyChapters', event.target.checked)}
            />
          }
          label={t('remux.copyChapters')}
        />
        <Typography variant="caption" color="text.secondary">
          {t('remux.copyChaptersHint')}
        </Typography>
      </InspectorField>

      <InspectorField>
        <FieldLabel htmlFor="workflow-chapters-file">{t('remux.chapters')}</FieldLabel>
        <TextField
          id="workflow-chapters-file"
          data-testid="workflow-chapters-file"
          size="small"
          fullWidth
          value={options.chaptersFile ?? ''}
          onChange={(event) => updateOption('chaptersFile', event.target.value || undefined)}
          helperText={!chaptersSupported ? t('remux.chaptersUnsupported', { container: outputExtension }) : t('remux.chaptersHint')}
        />
      </InspectorField>

      <InspectorField>
        <FieldLabel htmlFor="workflow-audio-sync">{t('remux.audioSync')}</FieldLabel>
        <TextField
          id="workflow-audio-sync"
          data-testid="workflow-audio-sync"
          size="small"
          fullWidth
          type="number"
          slotProps={{ htmlInput: { step: 0.1 } }}
          value={options.audioSyncSeconds ?? ''}
          onChange={(event) => updateOption('audioSyncSeconds', event.target.value === '' ? undefined : Number(event.target.value))}
          helperText={t('remux.audioSyncLossless')}
        />
      </InspectorField>
      <InspectorFieldFull>
        <FieldLabel>{t('remux.filtersTitle')}</FieldLabel>
        <VideoFiltersSection
          filterEntries={options.videoFilters ?? []}
          disabled={false}
          onChange={(entries) => updateOption('videoFilters', entries)}
        />
        {(options.videoFilters?.length ?? 0) > 0 && (
          <Typography variant="caption" color="warning.main">
            {t('remux.filtersReencodeWarning', { count: options.videoFilters?.length ?? 0 })}
          </Typography>
        )}
      </InspectorFieldFull>
    </>
  );
}
