/** Validation console and interactive local run console for Workflows. */

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, FormControl, InputLabel, MenuItem, Select, TextField, Typography } from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMagnifyingGlass, faRotateRight, faTrashCan, faXmark } from '@fortawesome/free-solid-svg-icons';
import { WORKFLOW_KIND, WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import type { WorkflowRunLogEntry } from '../../../shared/workflows/types';
import { currentWorkflowRun, latestWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import {
  ConsoleSection,
  DetailRow,
  EditorPanel,
  EventRow,
  EventTime,
  IssueCode,
  IssueRow,
  PanelHint,
  PanelTitle,
  RunControlRow,
  RunProgress,
  RuntimeInputRow,
  StatusChip,
  TimelineRow,
} from '../../styles/Workflows.styles';
import type { WorkflowRunPanelProps } from './Workflow.types';

/** Formats a run-log timestamp for the event console. */
function eventTime(entry: WorkflowRunLogEntry): string {
  return Number.isFinite(entry.timestamp) ? new Date(entry.timestamp).toLocaleTimeString() : '';
}

/** Displays validation issues, run history, and the selected run's progress. */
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
  const latestRun = useWorkflowStore(latestWorkflowRun);

  const runHistory = Object.values(runs).sort((left, right) => (right.startedAt ?? 0) - (left.startedAt ?? 0));
  const inputNode = activeDefinition?.graph.nodes.find((node) => node.kind === WORKFLOW_KIND.INPUT);
  const inputPath = inputNode?.data.kind === WORKFLOW_KIND.INPUT ? inputNode.data.path : undefined;
  const probePath = runtimeInputPath ?? inputPath;
  const stageNodes = activeDefinition?.graph.nodes.filter((node) => node.kind === WORKFLOW_KIND.STAGE) ?? [];
  const stageStatuses = currentRun?.stageStatuses ?? {};
  const timeline = stageNodes.map((stage) => ({
    id: stage.id,
    name: stage.data.kind === WORKFLOW_KIND.STAGE ? stage.data.name : stage.label,
    status: stageStatuses[stage.id],
  }));
  for (const [stageId, status] of Object.entries(stageStatuses)) {
    if (!timeline.some((item) => item.id === stageId)) {
      timeline.push({ id: stageId, name: t('workflows.node.stage'), status });
    }
  }
  const runEvents = currentRun?.events ?? [];
  const isActive = latestRun?.status === WORKFLOW_RUN_STATUS.QUEUED || latestRun?.status === WORKFLOW_RUN_STATUS.RUNNING;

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
          <FormControl size="small">
            <InputLabel id="workflow-run-history-label">{t('workflows.runHistory')}</InputLabel>
            <Select
              data-testid="workflow-run-history"
              labelId="workflow-run-history-label"
              label={t('workflows.runHistory')}
              value={currentRun?.runId ?? ''}
              onChange={handleSelectRun}
            >
              {!currentRun && <MenuItem value="">{t('workflows.noRunHistory')}</MenuItem>}
              {runHistory.map((run) => (
                <MenuItem key={run.runId} value={run.runId}>
                  {run.workflowName || t('workflows.run')}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            data-testid="workflow-cancel-run-panel"
            size="small"
            variant="outlined"
            color="error"
            startIcon={<FontAwesomeIcon icon={faXmark} />}
            onClick={() => latestRun && onCancel(latestRun.runId)}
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
        </RunControlRow>
        <RuntimeInputRow>
          <TextField
            data-testid="workflow-runtime-input"
            size="small"
            fullWidth
            label={t('workflows.runtimeInputPath')}
            value={runtimeInputPath ?? ''}
            onChange={(event) => setRuntimeInputPath(event.target.value || null)}
          />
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
        </RuntimeInputRow>
        <PanelHint>{t('workflows.probeHint')}</PanelHint>
      </ConsoleSection>

      {currentRun && (
        <ConsoleSection>
          <StatusChip label={t(`workflows.status.${currentRun.status}`)} $status={currentRun.status} variant="outlined" />
          <Typography data-testid="workflow-run-status-live" role="status" aria-live="polite" variant="body2">
            {t('workflows.runStatusAnnouncement', { status: t(`workflows.status.${currentRun.status}`) })}
          </Typography>
          <RunProgress
            data-testid="workflow-run-progress"
            variant="determinate"
            value={currentRun.progress}
            aria-label={t('workflows.runProgress')}
          />
          {currentRun.message && <PanelHint data-testid="workflow-run-message">{currentRun.message}</PanelHint>}
          {currentRun.runtimeInputPath && (
            <DetailRow data-testid="workflow-run-input-path">
              <Typography variant="body2" component="span">
                {t('workflows.runtimeInputPath')}:
              </Typography>
              <Typography variant="body2" component="span">
                {currentRun.runtimeInputPath}
              </Typography>
            </DetailRow>
          )}
          {currentRun.outputPath && (
            <DetailRow data-testid="workflow-run-output-path">
              <Typography variant="body2" component="span">
                {t('workflows.outputPath')}:
              </Typography>
              <Typography variant="body2" component="span">
                {currentRun.outputPath}
              </Typography>
            </DetailRow>
          )}
          {currentRun.error && (
            <DetailRow data-testid="workflow-run-error" $error>
              <Typography variant="body2" component="span">
                {t('workflows.error')}:
              </Typography>
              <Typography variant="body2" component="span">
                {currentRun.error}
              </Typography>
            </DetailRow>
          )}
        </ConsoleSection>
      )}

      {currentRun && (
        <ConsoleSection>
          <PanelTitle variant="body2">{t('workflows.stageTimeline')}</PanelTitle>
          {timeline.length === 0 && <PanelHint>{t('workflows.noStages')}</PanelHint>}
          {timeline.map((stage) => (
            <TimelineRow key={stage.id} data-testid={`workflow-stage-${stage.id}`}>
              <Typography variant="body2">{stage.name}</Typography>
              <StatusChip
                label={t(`workflows.status.${stage.status ?? WORKFLOW_RUN_STATUS.QUEUED}`)}
                $status={stage.status}
                variant="outlined"
              />
            </TimelineRow>
          ))}
        </ConsoleSection>
      )}

      {currentRun && (
        <ConsoleSection>
          <PanelTitle variant="body2">{t('workflows.runEvents')}</PanelTitle>
          {runEvents.length === 0 && <PanelHint>{t('workflows.noRunEvents')}</PanelHint>}
          {runEvents.map((event, index) => (
            <EventRow key={`${eventTime(event)}-${index}`} data-testid={`workflow-event-${index}`}>
              <EventTime>{eventTime(event)}</EventTime>
              <StatusChip label={t(`workflows.status.${event.status}`)} $status={event.status} variant="outlined" />
              <Typography variant="body2">{event.message ?? ''}</Typography>
            </EventRow>
          ))}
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
