/**
 * @fileoverview Source-stream picker for the Remux/Demux node properties.
 *
 * The standalone pages list the probed streams of the chosen file as a table of
 * checkboxes. A workflow node reads the output of the previous step, which
 * does not exist while the workflow is edited, so the picker probes the file
 * the node's chain starts from and offers the same checkbox selection over it.
 * When no file can be probed the raw `-map` text field is shown instead, since
 * it stays valid for any input.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Checkbox, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField } from '@mui/material';
import { buildPrimaryStreamMapEntries } from '../../../../shared/remux-utils';
import { MAP_SPEC_PLACEHOLDER, TRANSCODER_TYPES } from '../../../../shared/transcoder-constants';
import { workflowSourceFilePath } from '../../../../shared/workflows/input-source';
import type { MediaStreamInfo } from '../../../../shared/types';
import { useWorkflowStore } from '../../../stores/workflowStore';
import { StreamTable } from '../../../styles/StreamTable.styles';
import { StreamsHeaderBox, StreamsSelectStack } from '../../../styles/Remux.styles';
import { VisuallyHidden } from '../../../styles/a11y.styles';
import { DispositionChip, DispositionRow } from '../../../styles/StreamDetails.styles';
import { InspectorFieldFull } from '../../../styles/Workflows.styles';
import { FieldLabel } from '../../../styles/form.styles';
import { formatBitrate, formatSampleRate } from '../../../utils/formatters';
import InfoTooltip from '../../InfoTooltip';
import type { WorkflowStreamPickerProps, WorkflowStreamRow } from './WorkflowStreamPicker.types';

/** Placeholder shown for a stream detail the file does not report. */
const EMPTY_CELL = '—';

/**
 * Renders the channel count of an audio stream together with its declared
 * layout (e.g. `6 (5.1)`), falling back to whichever of the two the probe
 * reported.
 * @param {MediaStreamInfo} stream - The probed stream to describe.
 * @returns {string} The channel cell text.
 */
function channelCell(stream: MediaStreamInfo): string {
  const layout = stream.channelLayout?.trim();
  if (stream.channels == null) return layout || EMPTY_CELL;
  return layout ? `${stream.channels} (${layout})` : String(stream.channels);
}

/** Renders the source-stream picker of a Remux/Demux node. */
export default function WorkflowStreamPicker({
  value,
  onChange,
  label,
  hint,
  fieldId,
  splitValues,
  onSplitChange,
  fallbackContent,
}: WorkflowStreamPickerProps) {
  const { t } = useTranslation();
  const definition = useWorkflowStore((state) => state.activeDefinition);
  const runtimeInputPath = useWorkflowStore((state) => state.runtimeInputPath);
  const [rows, setRows] = useState<WorkflowStreamRow[] | null>(null);

  const sourcePath = useMemo(() => workflowSourceFilePath(definition, runtimeInputPath), [definition, runtimeInputPath]);

  useEffect(() => {
    let cancelled = false;
    if (!sourcePath) {
      setRows(null);
      return undefined;
    }
    const probe = window.electronAPI?.getMediaInfo;
    if (!probe) {
      setRows(null);
      return undefined;
    }
    probe(sourcePath, TRANSCODER_TYPES[0])
      .then((info) => {
        if (cancelled) return;
        const entries = buildPrimaryStreamMapEntries(info.streams ?? []);
        setRows(entries.length > 0 ? entries : null);
      })
      .catch(() => {
        if (!cancelled) setRows(null);
      });
    return () => {
      cancelled = true;
    };
  }, [sourcePath]);

  // An unset selection means "every stream", the same default the Remux page
  // applies after it probes a file, so the table starts fully checked.
  const selected = value ?? (rows ?? []).map((row) => row.spec);

  const toggle = useCallback(
    (spec: string) => {
      onChange(selected.includes(spec) ? selected.filter((entry) => entry !== spec) : [...selected, spec]);
    },
    [onChange, selected],
  );

  const setAll = useCallback(
    (keep: boolean) => {
      onChange(keep ? (rows ?? []).map((row) => row.spec) : []);
    },
    [onChange, rows],
  );

  const toggleSplit = useCallback(
    (spec: string) => {
      if (!onSplitChange) return;
      const current = splitValues ?? [];
      onSplitChange(current.includes(spec) ? current.filter((entry) => entry !== spec) : [...current, spec]);
    },
    [onSplitChange, splitValues],
  );

  if (!rows) {
    return (
      <InspectorFieldFull>
        <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
        <TextField
          id={fieldId}
          data-testid="workflow-map"
          size="small"
          fullWidth
          multiline
          minRows={2}
          placeholder={MAP_SPEC_PLACEHOLDER}
          helperText={hint}
          value={selected.join('\n')}
          onChange={(event) =>
            onChange(
              event.target.value
                .split('\n')
                .map((entry) => entry.trim())
                .filter((entry) => entry.length > 0),
            )
          }
        />
        {fallbackContent}
      </InspectorFieldFull>
    );
  }

  return (
    <InspectorFieldFull>
      <FieldLabel>
        {label}
        <InfoTooltip title={hint} />
      </FieldLabel>
      <StreamsHeaderBox>
        <StreamsSelectStack direction="row" spacing={1} useFlexGap>
          <Button size="small" variant="outlined" onClick={() => setAll(true)} data-testid="workflow-streams-all">
            {t('remux.selectAll')}
          </Button>
          <Button size="small" variant="outlined" onClick={() => setAll(false)} data-testid="workflow-streams-none">
            {t('remux.selectNone')}
          </Button>
        </StreamsSelectStack>
      </StreamsHeaderBox>
      <TableContainer tabIndex={0}>
        <StreamTable size="small" aria-label={label}>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <VisuallyHidden>{t('remux.selectAll')}</VisuallyHidden>
              </TableCell>
              {onSplitChange && (
                <TableCell>
                  {t('demux.splitChannels')}
                  <InfoTooltip title={t('demux.splitChannelsHint')} />
                </TableCell>
              )}
              <TableCell>{t('remux.streamIndex')}</TableCell>
              <TableCell>{t('remux.kind')}</TableCell>
              <TableCell>{t('mediaInfo.codec')}</TableCell>
              <TableCell>{t('mediaInfo.resolution')}</TableCell>
              <TableCell>{t('mediaInfo.frameRate')}</TableCell>
              <TableCell>{t('mediaInfo.bitrate')}</TableCell>
              <TableCell>{t('mediaInfo.language')}</TableCell>
              <TableCell>{t('mediaInfo.sampleRate')}</TableCell>
              <TableCell>{t('mediaInfo.channels')}</TableCell>
              <TableCell>{t('mediaInfo.streamTitle')}</TableCell>
              <TableCell>{t('mediaInfo.disposition')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map(({ stream, spec }) => (
              <TableRow key={spec} data-testid="workflow-stream-row">
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    checked={selected.includes(spec)}
                    onChange={() => toggle(spec)}
                    slotProps={{ input: { 'data-testid': `workflow-stream-${spec}` } }}
                    aria-label={t('remux.selectStream', { kind: t(`mediaInfo.${stream.type}`), index: stream.index })}
                  />
                </TableCell>
                {onSplitChange && (
                  <TableCell padding="checkbox">
                    {stream.type === 'audio' && (
                      <Checkbox
                        size="small"
                        checked={(splitValues ?? []).includes(spec)}
                        onChange={() => toggleSplit(spec)}
                        disabled={(stream.channels ?? 0) < 2}
                        slotProps={{ input: { 'data-testid': `workflow-split-${spec}` } }}
                        aria-label={t('demux.splitChannelsStream', { index: stream.index })}
                      />
                    )}
                  </TableCell>
                )}
                <TableCell>{stream.index}</TableCell>
                <TableCell>{t(`mediaInfo.${stream.type}`)}</TableCell>
                <TableCell>{stream.codec}</TableCell>
                <TableCell>{stream.width && stream.height ? `${stream.width}×${stream.height}` : EMPTY_CELL}</TableCell>
                <TableCell>{stream.frameRate ? `${stream.frameRate} fps` : EMPTY_CELL}</TableCell>
                <TableCell>{stream.bitrate ? formatBitrate(stream.bitrate) : EMPTY_CELL}</TableCell>
                <TableCell>{stream.language && stream.language.trim().toLowerCase() !== 'und' ? stream.language : EMPTY_CELL}</TableCell>
                <TableCell>{formatSampleRate(stream.sampleRate) || EMPTY_CELL}</TableCell>
                <TableCell>{channelCell(stream)}</TableCell>
                <TableCell>{stream.title ?? EMPTY_CELL}</TableCell>
                <TableCell>
                  {stream.disposition && stream.disposition.length > 0 ? (
                    <DispositionRow>
                      {stream.disposition.map((flag) => (
                        <DispositionChip key={flag} label={t(`mediaInfo.dispositionFlags.${flag}`, { defaultValue: flag })} size="small" />
                      ))}
                    </DispositionRow>
                  ) : (
                    EMPTY_CELL
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </StreamTable>
      </TableContainer>
    </InspectorFieldFull>
  );
}
