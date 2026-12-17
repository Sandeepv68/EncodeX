/** Merged inspector and run-console card for the Workflows editor. */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSliders, faTerminal } from '@fortawesome/free-solid-svg-icons';
import { latestWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import { WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import { DetailPanel, DetailTabPanel, DetailTabs } from '../../styles/Workflows.styles';
import WorkflowInspector from './WorkflowInspector';
import WorkflowRunPanel from './WorkflowRunPanel';
import type { WorkflowDetailPanelProps, WorkflowDetailTab } from './Workflow.types';

/** Shows the node inspector and run console as tabs in a single card. */
export default function WorkflowDetailPanel({
  onCancel,
  onRerun,
  onProbeInput,
  onSelectRuntimeInput,
  onBrowseInput,
  onBrowseOutput,
}: WorkflowDetailPanelProps) {
  const { t } = useTranslation();
  const selectedNodeId = useWorkflowStore((state) => state.selectedNodeId);
  const latestRun = useWorkflowStore(latestWorkflowRun);
  const [tab, setTab] = useState<WorkflowDetailTab>('console');

  const isActive = latestRun?.status === WORKFLOW_RUN_STATUS.QUEUED || latestRun?.status === WORKFLOW_RUN_STATUS.RUNNING;

  useEffect(() => {
    if (selectedNodeId) setTab('inspector');
  }, [selectedNodeId]);

  useEffect(() => {
    if (isActive) setTab('console');
  }, [isActive]);

  return (
    <DetailPanel>
      <DetailTabs
        value={tab}
        onChange={(_event, next: WorkflowDetailTab) => setTab(next)}
        textColor="inherit"
        aria-label={t('workflows.detailTabsLabel')}
        data-testid="workflow-detail-tabs"
      >
        <Tab
          id="workflow-tab-console"
          value="console"
          label={t('workflows.runPanelTitle')}
          icon={<FontAwesomeIcon icon={faTerminal} />}
          iconPosition="start"
          aria-controls="workflow-tabpanel-console"
          data-testid="workflow-tab-console"
        />
        <Tab
          id="workflow-tab-inspector"
          value="inspector"
          label={t('workflows.inspectorTitle')}
          icon={<FontAwesomeIcon icon={faSliders} />}
          iconPosition="start"
          aria-controls="workflow-tabpanel-inspector"
          data-testid="workflow-tab-inspector"
        />
      </DetailTabs>
      <DetailTabPanel
        role="tabpanel"
        id="workflow-tabpanel-console"
        aria-labelledby="workflow-tab-console"
        hidden={tab !== 'console'}
        data-testid="workflow-tabpanel-console"
        tabIndex={0}
      >
        <WorkflowRunPanel
          embedded
          onCancel={onCancel}
          onRerun={onRerun}
          onProbeInput={onProbeInput}
          onSelectRuntimeInput={onSelectRuntimeInput}
        />
      </DetailTabPanel>
      <DetailTabPanel
        role="tabpanel"
        id="workflow-tabpanel-inspector"
        aria-labelledby="workflow-tab-inspector"
        hidden={tab !== 'inspector'}
        data-testid="workflow-tabpanel-inspector"
        tabIndex={0}
      >
        <WorkflowInspector embedded onBrowseInput={onBrowseInput} onBrowseOutput={onBrowseOutput} />
      </DetailTabPanel>
    </DetailPanel>
  );
}
