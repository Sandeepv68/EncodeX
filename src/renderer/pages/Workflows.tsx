/**
 * @fileoverview Workflows page: visual pipeline editor with a persisted
 * definition library.
 *
 * This page composes the shared editor store, React Flow canvas, node palette,
 * inspector, stage list, validation console, local run panel, and library
 * drawer. The bridge-loaded library is initialized on mount before a blank
 * definition is created for a new session.
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ReactFlowProvider } from '@xyflow/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDiagramProject } from '@fortawesome/free-solid-svg-icons';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material';
import { WORKFLOW_RUN_STATUS } from '../../shared/workflows/types';
import PageContainer from '../components/PageContainer';
import WorkflowCanvas from '../components/workflows/WorkflowCanvas';
import WorkflowInspector from '../components/workflows/WorkflowInspector';
import WorkflowLibraryDrawer from '../components/workflows/WorkflowLibraryDrawer';
import WorkflowNodePalette from '../components/workflows/WorkflowNodePalette';
import WorkflowRunPanel from '../components/workflows/WorkflowRunPanel';
import WorkflowStageList from '../components/workflows/WorkflowStageList';
import WorkflowToolbar from '../components/workflows/WorkflowToolbar';
import { useWorkflows } from '../hooks/useWorkflows';
import { latestWorkflowRun, useWorkflowStore } from '../stores/workflowStore';
import { EditorGrid, EditorLayout } from '../styles/Workflows.styles';

/** Renders the `/workflows` route. */
export default function Workflows() {
  const { t } = useTranslation();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [saveAsName, setSaveAsName] = useState('');
  const {
    activeDefinition,
    validationIssues,
    isDirty,
    initialize,
    newWorkflow,
    renameWorkflow,
    saveWorkflow,
    saveWorkflowAs,
    duplicateWorkflow,
    deleteWorkflow,
    importWorkflow,
    exportWorkflow,
    selectInput,
    run,
    rerun,
    probeInput,
    selectRuntimeInput,
    cancel,
  } = useWorkflows();
  const latestRun = useWorkflowStore(latestWorkflowRun);
  const isRunning = latestRun?.status === WORKFLOW_RUN_STATUS.RUNNING || latestRun?.status === WORKFLOW_RUN_STATUS.QUEUED;

  useEffect(() => {
    let cancelled = false;
    void initialize().then(() => {
      if (cancelled) return;
      if (!useWorkflowStore.getState().activeDefinition) newWorkflow();
    });
    return () => {
      cancelled = true;
    };
  }, [initialize, newWorkflow]);

  const openSaveAs = () => {
    setSaveAsName(activeDefinition?.name ?? '');
    setSaveAsOpen(true);
  };

  const confirmSaveAs = async () => {
    const saved = await saveWorkflowAs(saveAsName);
    if (saved) setSaveAsOpen(false);
  };

  return (
    <PageContainer title={t('workflows.title')} icon={<FontAwesomeIcon icon={faDiagramProject} />} paper={false} fill>
      <EditorLayout>
        <WorkflowToolbar
          name={activeDefinition?.name ?? ''}
          issueCount={validationIssues.length}
          isDirty={isDirty}
          hasDefinition={!!activeDefinition}
          onRename={renameWorkflow}
          onNew={() => {
            newWorkflow();
            setLibraryOpen(false);
          }}
          onOpenLibrary={() => setLibraryOpen(true)}
          onSave={() => void saveWorkflow()}
          onSaveAs={openSaveAs}
          onDuplicate={() => activeDefinition && void duplicateWorkflow(activeDefinition.id)}
          onDelete={() => activeDefinition && void deleteWorkflow(activeDefinition.id)}
          onImport={() => void importWorkflow()}
          onExport={() => activeDefinition && void exportWorkflow(activeDefinition.id)}
          onSelectInput={() => void selectInput()}
          onRun={run}
          isRunning={isRunning}
          onCancel={() => latestRun && void cancel(latestRun.runId)}
        />
        <EditorGrid>
          <WorkflowNodePalette />
          <ReactFlowProvider>
            <WorkflowCanvas />
          </ReactFlowProvider>
          <WorkflowStageList />
        </EditorGrid>
        <WorkflowInspector />
        <WorkflowRunPanel
          onCancel={(runId) => void cancel(runId)}
          onRerun={() => void rerun()}
          onProbeInput={(path) => void probeInput(path)}
          onSelectRuntimeInput={() => void selectRuntimeInput()}
        />
      </EditorLayout>
      <WorkflowLibraryDrawer open={libraryOpen} onClose={() => setLibraryOpen(false)} />
      <Dialog
        data-testid="workflow-save-as-dialog"
        open={saveAsOpen}
        onClose={() => setSaveAsOpen(false)}
        aria-labelledby="workflow-save-as-title"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle id="workflow-save-as-title">{t('workflows.saveAsTitle')}</DialogTitle>
        <DialogContent>
          <TextField
            data-testid="workflow-save-as-name"
            fullWidth
            size="small"
            label={t('workflows.fields.name')}
            value={saveAsName}
            onChange={(event) => setSaveAsName(event.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button data-testid="workflow-save-as-cancel" onClick={() => setSaveAsOpen(false)}>
            {t('workflows.cancel')}
          </Button>
          <Button
            data-testid="workflow-save-as-confirm"
            variant="contained"
            onClick={() => void confirmSaveAs()}
            disabled={!saveAsName.trim()}
          >
            {t('workflows.saveAsConfirm')}
          </Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
}
