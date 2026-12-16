/**
 * @fileoverview Remux node properties for the Workflows inspector.
 *
 * Mirrors the Remux page (`src/renderer/pages/Remux.tsx`): source stream
 * selection (`-map` specs), added subtitle/audio tracks, cover art, chapter
 * handling, primary audio delay, and the shared video-filter chain.
 */

import { useTranslation } from 'react-i18next';
import { Button, FormControlLabel, MenuItem, Switch, TextField } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrashCan } from '@fortawesome/free-solid-svg-icons';
import type { RemuxInput } from '../../../../shared/types';
import { WORKFLOW_KIND } from '../../../../shared/workflows/types';
import { useWorkflowStore } from '../../../stores/workflowStore';
import { VideoFiltersSection } from '../../VideoFiltersSection';
import { InspectorField, InspectorFieldFull, InspectorFlexColumn, InspectorFlexRow } from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import type { WorkflowNodeOptionFieldsProps } from '../Workflow.types';

/** Containers that store cover art as an attached stream instead of a disposition. */
const ATTACHMENT_CONTAINERS = ['mkv', 'webm'];

/** Codecs offered for an added track. */
const TRACK_CODECS = ['copy', 'aac', 'mp3', 'opus', 'srt', 'mov_text', 'ass'] as const;

/** Renders the Remux node properties. */
export default function WorkflowRemuxFields({ options, updateOption }: WorkflowNodeOptionFieldsProps) {
  const { t } = useTranslation();
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const outputNode = activeDefinition?.graph.nodes.find((item) => item.data.kind === WORKFLOW_KIND.OUTPUT);
  const outputExtension = outputNode?.data.kind === WORKFLOW_KIND.OUTPUT ? (outputNode.data.extension ?? '').toLowerCase() : '';
  const additionalInputs = options.additionalInputs ?? [];
  const tracks = additionalInputs.filter((entry) => !entry.attachment && entry.disposition !== 'attached_pic');
  const coverArt = additionalInputs.find((entry) => entry.attachment || entry.disposition === 'attached_pic');

  const setAdditionalInputs = (nextTracks: RemuxInput[], nextCoverArt?: RemuxInput) => {
    const all = nextCoverArt ? [...nextTracks, nextCoverArt] : nextTracks;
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

  const addTrack = () => {
    setAdditionalInputs([...tracks, { path: '', map: [], codec: 'copy' }], coverArt);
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
      <InspectorFieldFull>
        <FieldLabel>{t('remux.audioTracks')}</FieldLabel>
        <InspectorFlexColumn>
          {tracks.map((track, index) => (
            <InspectorFlexRow key={`${index}-${track.path}`}>
              <TextField
                size="small"
                fullWidth
                data-testid={`workflow-track-path-${index}`}
                value={track.path}
                onChange={(event) => updateTrack(index, { path: event.target.value })}
              />
              <TextField
                select
                size="small"
                data-testid={`workflow-track-codec-${index}`}
                value={track.codec ?? 'copy'}
                onChange={(event) => updateTrack(index, { codec: event.target.value })}
              >
                {TRACK_CODECS.map((codec) => (
                  <MenuItem key={codec} value={codec}>
                    {codec}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                size="small"
                type="number"
                data-testid={`workflow-track-sync-${index}`}
                value={track.syncOffsetSeconds ?? ''}
                onChange={(event) =>
                  updateTrack(index, {
                    syncOffsetSeconds: event.target.value === '' ? undefined : Number(event.target.value),
                  })
                }
              />
              <Button size="small" color="error" data-testid={`workflow-track-remove-${index}`} onClick={() => removeTrack(index)}>
                <FontAwesomeIcon icon={faTrashCan} />
              </Button>
            </InspectorFlexRow>
          ))}
          <Button size="small" variant="outlined" startIcon={<FontAwesomeIcon icon={faPlus} />} onClick={addTrack}>
            {t('remux.addAudioTrack')}
          </Button>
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
        />
      </InspectorField>
      <InspectorField>
        <FormControlLabel
          control={
            <Switch checked={options.copyChapters ?? false} onChange={(event) => updateOption('copyChapters', event.target.checked)} />
          }
          label={t('workflows.fields.copyChapters')}
        />
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-chapters-file">{t('workflows.fields.chaptersFile')}</FieldLabel>
        <TextField
          id="workflow-chapters-file"
          data-testid="workflow-chapters-file"
          size="small"
          fullWidth
          value={options.chaptersFile ?? ''}
          onChange={(event) => updateOption('chaptersFile', event.target.value || undefined)}
        />
      </InspectorField>
      <InspectorField>
        <FieldLabel htmlFor="workflow-audio-sync">{t('workflows.fields.audioSyncSeconds')}</FieldLabel>
        <TextField
          id="workflow-audio-sync"
          data-testid="workflow-audio-sync"
          size="small"
          fullWidth
          type="number"
          slotProps={{ htmlInput: { step: 0.1 } }}
          value={options.audioSyncSeconds ?? ''}
          onChange={(event) => updateOption('audioSyncSeconds', event.target.value === '' ? undefined : Number(event.target.value))}
        />
      </InspectorField>
      <InspectorFieldFull>
        <FieldLabel>{t('workflows.fields.videoFilters')}</FieldLabel>
        <VideoFiltersSection
          filterEntries={options.videoFilters ?? []}
          disabled={false}
          onChange={(entries) => updateOption('videoFilters', entries)}
        />
      </InspectorFieldFull>
    </>
  );
}
