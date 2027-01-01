/** Validation console and interactive local run console for Workflows. */

import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { observeElementRect, useVirtualizer } from '@tanstack/react-virtual';
import { Button, FormControl, MenuItem, Select, Typography } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faRotateRight, faTrashCan, faXmark } from '@fortawesome/free-solid-svg-icons';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type { WorkflowRunLogEntry } from '../../../shared/workflows/types';
import { currentWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import {
  ConsoleSection,
  EditorPanel,
  EventCanvas,
  EventList,
  EventRow,
  EventSlot,
  EventTime,
  IssueCode,
  IssueRow,
  PanelHint,
  PanelTitle,
  RunControlRow,
  RunHistoryField,
  RunRuntimeField,
  RunRuntimeInput,
  StatusChip,
} from '../../styles/Workflows.styles';
import { FieldLabel } from '../../styles/form.styles';
import type { WorkflowRunPanelProps } from './Workflow.types';

/** Viewport height used when the event list has not been laid out yet. */
const FALLBACK_VIEWPORT_HEIGHT = 240;

/** Formats a run-log timestamp for the event console. */
function eventTime(entry: WorkflowRunLogEntry): string {
  return Number.isFinite(entry.timestamp) ? new Date(entry.timestamp).toLocaleTimeString() : '';
}

/** Displays validation issues, run history, and the selected run's event log. */
export default function WorkflowRunPanel({
  embedded = false,
  onCancel,
  onRerun,
  onProbeInput,
  onSelectRuntimeInput,
}: WorkflowRunPanelProps) {
  const { t } = useTranslation();
  const validationIssues = useWorkflowStore((state) => state.validationIssues);
  const runs = useWorkflowStore((state) => state.runs);
  const activeDefinition = useWorkflowStore((state) => state.activeDefinition);
  const runtimeInputPath = useWorkflowStore((state) => state.runtimeInputPath);
  const setRuntimeInputPath = useWorkflowStore((state) => state.setRuntimeInputPath);
  const selectRun = useWorkflowStore((state) => state.selectRun);
  const clearRuns = useWorkflowStore((state) => state.clearRuns);
  const currentRun = useWorkflowStore(currentWorkflowRun);
  const runHistory = Object.values(runs).sort((left, right) => (right.startedAt ?? 0) - (left.startedAt ?? 0));
  const inputNode = activeDefinition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
  const inputPath = inputNode?.data.kind === WORKFLOW_KIND.INPUT ? inputNode.data.path : undefined;
  const probePath = runtimeInputPath ?? inputPath;
  const runEvents = currentRun?.events ?? [];
  // The console shows one run at a time, so its cancel button acts on that
  // run - not on whichever run reported last.
  const isActive = currentRun?.status === WORKFLOW_RUN_STATUS.QUEUED || currentRun?.status === WORKFLOW_RUN_STATUS.RUNNING;
  const eventListRef = useRef<HTMLDivElement | null>(null);
  const eventVirtualizer = useVirtualizer({
    count: runEvents.length,
    getScrollElement: () => eventListRef.current,
    estimateSize: () => 36,
    overscan: 8,
    // A container that has not been laid out yet (or never will be, in a
    // headless DOM) measures as zero-height, which would hide every event.
    // The fallback keeps the first screenful rendered.
    observeElementRect: (instance, callback) =>
      observeElementRect(instance, (rect) => callback({ ...rect, height: rect.height || FALLBACK_VIEWPORT_HEIGHT })),
  });
  const scrollToIndex = eventVirtualizer.scrollToIndex;

  useEffect(() => {
    if (runEvents.length === 0) return;
    scrollToIndex(runEvents.length - 1, { align: 'end' });
  }, [runEvents.length, scrollToIndex, currentRun?.runId]);

  const handleSelectRun = (event: SelectChangeEvent) => selectRun(event.target.value);

  const renderPanel = (content: ReactNode) =>
    embedded ? (
      <>{content}</>
    ) : (
      <EditorPanel role="region" aria-label={t('workflows.runPanelLabel')}>
        <PanelTitle variant="h2">{t('workflows.runPanelTitle')}</PanelTitle>
        {content}
      </EditorPanel>
    );

  return renderPanel(
    <>
      <ConsoleSection>
        <RunControlRow>
          <RunHistoryField>
            <FieldLabel id="workflow-run-history-label">{t('workflows.runHistory')}</FieldLabel>
            <FormControl size="small" fullWidth>
              <Select
                data-testid="workflow-run-history"
                labelId="workflow-run-history-label"
                value={currentRun?.runId ?? ''}
                onChange={handleSelectRun}
              >
                {!currentRun && <MenuItem value="">{t('workflows.noRunHistory')}</MenuItem>}
                {runHistory.map((run) => {
                  const timestamp = Number.isFinite(run.startedAt) ? new Date(run.startedAt).toLocaleString() : run.runId;
                  return (
                    <MenuItem key={run.runId} value={run.runId}>
                      {run.workflowName || t('workflows.run')} · {timestamp} · {run.runId}
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>
          </RunHistoryField>
          <Button
            data-testid="workflow-cancel-run-panel"
            size="small"
            variant="outlined"
            color="error"
            startIcon={<FontAwesomeIcon icon={faXmark} />}
            onClick={() => currentRun && onCancel(currentRun.runId)}
            disabled={!isActive}
          >
            {t('workflows.cancelRun')}
          </Button>
          <Button
            data-testid="workflow-rerun"
            size="small"
            variant="outlined"
            startIcon={<FontAwesomeIcon icon={faRotateRight} />}
            onClick={onRerun}
            disabled={!activeDefinition}
          >
            {t('workflows.rerun')}
          </Button>
          <Button
            data-testid="workflow-clear-history"
            size="small"
            variant="text"
            startIcon={<FontAwesomeIcon icon={faTrashCan} />}
            onClick={clearRuns}
            disabled={runHistory.length === 0}
          >
            {t('workflows.clearHistory')}
          </Button>
          <RunRuntimeField>
            <FieldLabel htmlFor="workflow-runtime-input">{t('workflows.runtimeInputPath')}</FieldLabel>
            <RunRuntimeInput
              id="workflow-runtime-input"
              data-testid="workflow-runtime-input"
              size="small"
              value={runtimeInputPath ?? ''}
              onChange={(event) => setRuntimeInputPath(event.target.value || null)}
            />
          </RunRuntimeField>
          <Button data-testid="workflow-browse-runtime-input" size="small" variant="outlined" onClick={onSelectRuntimeInput}>
            {t('workflows.browse')}
          </Button>
          <Button
            data-testid="workflow-probe-input"
            size="small"
            variant="outlined"
            startIcon={<FontAwesomeIcon icon={faMagnifyingGlass} />}
            onClick={() => onProbeInput()}
            disabled={!probePath}
          >
            {t('workflows.probeInput')}
          </Button>
        </RunControlRow>
        <PanelHint>{t('workflows.probeHint')}</PanelHint>
      </ConsoleSection>

      {currentRun && (
        <ConsoleSection data-testid="workflow-run-events">
          <PanelTitle variant="body2">{t('workflows.runEvents')}</PanelTitle>
          {runEvents.length === 0 && <PanelHint>{t('workflows.noRunEvents')}</PanelHint>}
          {runEvents.length > 0 && (
            <EventList ref={eventListRef} data-testid="workflow-run-events-list">
              <EventCanvas $height={eventVirtualizer.getTotalSize()}>
                {eventVirtualizer
                  .getVirtualItems()
                  .filter((virtualRow) => runEvents[virtualRow.index] !== undefined)
                  .map((virtualRow) => {
                    const event = runEvents[virtualRow.index];
                    return (
                      <EventSlot
                        key={virtualRow.key}
                        data-index={virtualRow.index}
                        ref={eventVirtualizer.measureElement}
                        $offset={virtualRow.start}
                      >
                        <EventRow data-testid={`workflow-event-${virtualRow.index}`}>
                          <EventTime>{eventTime(event)}</EventTime>
                          <StatusChip label={t(`workflows.status.${event.status}`)} $status={event.status} variant="outlined" />
                          <Typography variant="body2">{event.message ?? ''}</Typography>
                        </EventRow>
                      </EventSlot>
                    );
                  })}
              </EventCanvas>
            </EventList>
          )}
        </ConsoleSection>
      )}

      <ConsoleSection>
        {validationIssues.map((issue, index) => (
          <IssueRow key={`${issue.code}-${issue.nodeId ?? index}`} data-testid={`workflow-issue-${issue.code}`}>
            <IssueCode>{issue.code}</IssueCode>
            <Typography variant="body2">{issue.message}</Typography>
          </IssueRow>
        ))}
        {validationIssues.length === 0 && !currentRun && <PanelHint>{t('workflows.noIssues')}</PanelHint>}
        {currentRun?.status === WORKFLOW_RUN_STATUS.QUEUED && <PanelHint>{t('workflows.runQueuedHint')}</PanelHint>}
      </ConsoleSection>
    </>,
  );
}
