/** Merged inspector and run-console card for the Workflows editor. */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSliders, faTerminal, faWindowMinimize, faWindowRestore } from '@fortawesome/free-solid-svg-icons';
import { latestWorkflowRun, useWorkflowStore } from '../../stores/workflowStore';
import { WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';
import {
  DetailContent,
  DetailContentBody,
  DetailMinimizeButton,
  DetailPanel,
  DetailTabBar,
  DetailTabButton,
  DetailTabButtons,
  DetailTabPanel,
  DetailTabs,
} from '../../styles/Workflows.styles';
import TooltipIfEnabled from '../TooltipIfEnabled';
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
  const [minimized, setMinimized] = useState(false);

  const isActive = latestRun?.status === WORKFLOW_RUN_STATUS.QUEUED || latestRun?.status === WORKFLOW_RUN_STATUS.RUNNING;

  useEffect(() => {
    if (selectedNodeId) setTab('inspector');
  }, [selectedNodeId]);

  useEffect(() => {
    if (isActive) setTab('console');
  }, [isActive]);

  const minimizeLabel = minimized ? t('workflows.restoreDetails') : t('workflows.minimizeDetails');

  return (
    <DetailPanel $minimized={minimized}>
      <DetailTabBar $minimized={minimized}>
        {minimized ? (
          <DetailTabButtons role="tablist" aria-label={t('workflows.detailTabsLabel')}>
            <DetailTabButton
              role="tab"
              id="workflow-tab-console"
              aria-selected={tab === 'console'}
              aria-controls="workflow-tabpanel-console"
              data-testid="workflow-tab-console"
              onClick={() => {
                setTab('console');
                setMinimized(false);
              }}
            >
              <FontAwesomeIcon icon={faTerminal} />
              {t('workflows.runPanelTitle')}
            </DetailTabButton>
            <DetailTabButton
              role="tab"
              id="workflow-tab-inspector"
              aria-selected={tab === 'inspector'}
              aria-controls="workflow-tabpanel-inspector"
              data-testid="workflow-tab-inspector"
              onClick={() => {
                setTab('inspector');
                setMinimized(false);
              }}
            >
              <FontAwesomeIcon icon={faSliders} />
              {t('workflows.inspectorTitle')}
            </DetailTabButton>
          </DetailTabButtons>
        ) : (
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
        )}
        <TooltipIfEnabled title={minimizeLabel} placement="top">
          <DetailMinimizeButton
            size="small"
            data-testid="workflow-detail-minimize"
            aria-label={minimizeLabel}
            aria-expanded={!minimized}
            onClick={() => setMinimized((current) => !current)}
          >
            <FontAwesomeIcon icon={minimized ? faWindowRestore : faWindowMinimize} />
          </DetailMinimizeButton>
        </TooltipIfEnabled>
      </DetailTabBar>
      <DetailContent $minimized={minimized} data-testid="workflow-detail-content">
        <DetailContentBody>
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
        </DetailContentBody>
      </DetailContent>
    </DetailPanel>
  );
}
