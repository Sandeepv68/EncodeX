/**
 * @fileoverview Remux node properties for the Workflows inspector.
 *
 * Mirrors the Remux page (`src/renderer/pages/Remux.tsx`): source stream
 * selection (`-map` specs), added subtitle/audio tracks, cover art, chapter
 * handling, primary audio delay, and the shared video-filter chain.
 */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FormControlLabel, IconButton, InputAdornment, MenuItem, Switch, TextField, Tooltip, Typography } from '@mui/material';
import { styled } from '@mui/material/styles';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faImage, faPlus, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import type { MediaStreamInfo, RemuxInput } from '../../../../shared/types';
import { WORKFLOW_KIND } from '../../../../shared/workflows/types';
import { getExtension, isContainerCompatibleWithChapters, isContainerCompatibleWithCover } from '../../../../shared/codec-containers';
import { SUBTITLE_CODEC_CONTAINERS, TRANSCODER_TYPES } from '../../../../shared/transcoder-constants';
import { AUDIO_EXTENSIONS, SUBTITLE_EXTENSIONS } from '../../../../shared/file-extensions';
import { LOG_FAILED_TO_GET_MEDIA_INFO } from '../../../../shared/log-constants';
import { Logger } from '../../../../shared/logger';
import { useWorkflowStore } from '../../../stores/workflowStore';
import { usePreviewThumbnail } from '../../../hooks/usePreviewThumbnail';
import { fileName } from '../../../utils/path-utils';
import InfoTooltip from '../../InfoTooltip';
import MediaPreview from '../../MediaPreview';
import { VideoFiltersSection } from '../../VideoFiltersSection';
import {
  InspectorAddTrackButton,
  InspectorField,
  InspectorFieldFull,
  InspectorFlexColumn,
  InspectorFlexRow,
} from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import { FlexibleText, SyncOffsetField } from '../../../styles/Remux.styles';
import WorkflowStreamPicker from './WorkflowStreamPicker';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';
import type { TrackKind } from './WorkflowRemuxFields.types';

/** Containers that store cover art as an attached stream instead of a disposition. */
const ATTACHMENT_CONTAINERS = ['mkv', 'webm'];

/** Default subtitle codec when no container-specific guidance exists. */
const DEFAULT_SUBTITLE_CODEC = 'subrip';

/** Cover-art image extensions the thumbnail picker accepts. */
const THUMBNAIL_EXTENSIONS = ['jpg', 'jpeg', 'png'];

const log = new Logger('renderer/components/workflows/fields/WorkflowRemuxFields');

/** Codec picker with room for the selected codec and its dropdown arrow. */
const SubtitleCodecSelect = styled(TextField)(({ theme }) => ({
  minWidth: theme.typography.pxToRem(140),
  '& .MuiSelect-select': {
    paddingInline: theme.spacing(1.5, 4),
  },
}));

const TrackDetails = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
  flex: '1 1 auto',
  minWidth: 0,
}));

/** Row that pairs the cover-art browse button with its remove action. */
const CoverArtActions = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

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
  const [audioInfoByPath, setAudioInfoByPath] = useState<Record<string, MediaStreamInfo>>({});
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
    const probedInfo = window.electronAPI?.getMediaInfo
      ? await Promise.all(
          files.map(async (path) => {
            try {
              const media = await window.electronAPI.getMediaInfo(path, TRANSCODER_TYPES[0]);
              return [path, media.streams?.find((stream) => stream.type === 'audio')] as const;
            } catch (err: unknown) {
              log.error(LOG_FAILED_TO_GET_MEDIA_INFO, err);
              return [path, undefined] as const;
            }
          }),
        )
      : [];
    setAudioInfoByPath((previous) => {
      const next = { ...previous };
      for (const [path, info] of probedInfo) {
        if (info) next[path] = info;
      }
      return next;
    });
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

  const browseCoverArt = async () => {
    if (!window.electronAPI?.selectFile) return;
    const file = await window.electronAPI.selectFile([{ name: t('remux.thumbnail'), extensions: [...THUMBNAIL_EXTENSIONS] }]);
    if (file) setCoverArt(file);
  };

  const coverArtPreview = usePreviewThumbnail(coverArt?.path);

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
        <FieldLabel>
          {t('remux.subtitles')}
          <InfoTooltip title={t('remux.subtitlesHint')} />
        </FieldLabel>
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
          {subtitleTracks.map(({ entry, index }, subtitleIndex) => (
            <InspectorFlexRow key={`sub-${subtitleIndex}-${entry.path}`}>
              <TrackDetails>
                <Typography variant="body2" noWrap data-testid={`workflow-subtitle-path-${subtitleIndex}`}>
                  {fileName(entry.path)}
                </Typography>
              </TrackDetails>
              <SubtitleCodecSelect
                select
                size="small"
                data-testid={`workflow-subtitle-codec-${subtitleIndex}`}
                value={entry.codec ?? 'copy'}
                onChange={(event) => updateTrack(index, { codec: event.target.value })}
              >
                {subtitleCodecs.map((codec) => (
                  <MenuItem key={codec} value={codec}>
                    {codec}
                  </MenuItem>
                ))}
              </SubtitleCodecSelect>
              <Tooltip title={t('remux.removeSubtitle')} arrow>
                <IconButton
                  size="small"
                  color="error"
                  aria-label={t('remux.removeSubtitle')}
                  data-testid={`workflow-subtitle-remove-${subtitleIndex}`}
                  onClick={() => removeTrack(index)}
                >
                  <FontAwesomeIcon icon={faTrashCan} />
                </IconButton>
              </Tooltip>
            </InspectorFlexRow>
          ))}
        </InspectorFlexColumn>
      </InspectorFieldFull>

      <InspectorFieldFull data-testid="workflow-audio-tracks-field">
        <FieldLabel>
          {t('remux.audioTracks')}
          <InfoTooltip title={t('remux.audioTracksHint')} />
        </FieldLabel>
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
          {audioTracks.map(({ entry, index }, audioIndex) => {
            const info = audioInfoByPath[entry.path];
            return (
              <InspectorFlexRow key={`audio-${audioIndex}-${entry.path}`}>
                <TrackDetails>
                  <FlexibleText
                    variant="body2"
                    noWrap
                    data-testid={`workflow-audio-path-${audioIndex}`}
                    title={`${fileName(entry.path)}${info ? ` • ${info.codec} ${info.channels != null ? `${info.channels}ch` : ''}` : ''}`}
                  >
                    {fileName(entry.path)}
                  </FlexibleText>
                  {info && (
                    <Typography variant="caption" color="text.secondary" noWrap data-testid={`workflow-audio-info-${audioIndex}`}>
                      {info.codec}
                      {info.channels != null ? ` • ${info.channels}ch` : ''}
                      {info.language ? ` • ${info.language}` : ''}
                    </Typography>
                  )}
                </TrackDetails>
                <SyncOffsetField
                  type="number"
                  size="small"
                  value={entry.syncOffsetSeconds ?? ''}
                  onChange={(event) => {
                    const raw = event.target.value;
                    updateTrack(index, { syncOffsetSeconds: raw === '' ? 0 : Number(raw) });
                  }}
                  slotProps={{
                    htmlInput: {
                      'aria-label': t('remux.addedTrackDelay'),
                      step: '0.1',
                      'data-testid': `workflow-audio-sync-${audioIndex}`,
                    },
                    input: {
                      endAdornment: <InputAdornment position="end">s</InputAdornment>,
                    },
                  }}
                />
                <Tooltip title={t('remux.removeAudioTrack')} arrow>
                  <IconButton
                    size="small"
                    color="error"
                    aria-label={t('remux.removeAudioTrack')}
                    data-testid={`workflow-audio-remove-${audioIndex}`}
                    onClick={() => removeTrack(index)}
                  >
                    <FontAwesomeIcon icon={faTrashCan} />
                  </IconButton>
                </Tooltip>
              </InspectorFlexRow>
            );
          })}
        </InspectorFlexColumn>
      </InspectorFieldFull>

      <InspectorField>
        <FieldLabel>{t('remux.thumbnail')}</FieldLabel>
        <CoverArtActions>
          <Button
            id="workflow-cover-art"
            size="small"
            variant="outlined"
            startIcon={<FontAwesomeIcon icon={faImage} />}
            disabled={!thumbnailSupported}
            onClick={browseCoverArt}
            data-testid="workflow-cover-art"
          >
            {t('remux.addThumbnail')}
          </Button>
        </CoverArtActions>
        {coverArt && (
          <MediaPreview
            imageSrc={coverArtPreview}
            alt={fileName(coverArt.path)}
            removeLabel={t('remux.removeThumbnail')}
            testId="workflow-cover-art-preview"
            removeTestId="workflow-remove-cover-art"
            variant="square"
            onRemove={() => setCoverArt('')}
          >
            <Typography variant="body2" color="text.secondary">
              {fileName(coverArt.path)}
            </Typography>
          </MediaPreview>
        )}
        <Typography variant="caption" color={!thumbnailSupported ? 'warning.main' : 'text.secondary'} data-testid="workflow-cover-art-hint">
          {!thumbnailSupported ? t('remux.thumbnailUnsupported', { container: outputExtension }) : t('remux.thumbnailHint')}
        </Typography>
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
