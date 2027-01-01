/**
 * @fileoverview Workflows page: visual pipeline editor with a persisted
 * definition library.
 *
 * This page composes the shared editor store, React Flow canvas, node palette,
 * inspector, validation console, local run panel, and library
 * drawer. The bridge-loaded library is initialized on mount before a blank
 * definition is created for a new session.
 */

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ReactFlowProvider } from '@xyflow/react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDiagramProject } from '@fortawesome/free-solid-svg-icons';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  MenuItem,
  Select,
  Stack,
  Switch,
  TextField,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import { WORKFLOW_RUN_STATUS } from '../../shared/workflows/types';
import type { WorkflowBackend, WorkflowSettings } from '../../shared/workflows/types';
import { DEFAULT_WORKFLOW_SETTINGS, WORKFLOW_BACKENDS } from '../../shared/workflows/defaults';
import PageContainer from '../components/PageContainer';
import ConfirmDialog from '../components/ConfirmDialog';
import FormField from '../components/FormField';
import WorkflowCanvas from '../components/workflows/WorkflowCanvas';
import WorkflowDetailPanel from '../components/workflows/WorkflowDetailPanel';
import WorkflowLibraryDrawer from '../components/workflows/WorkflowLibraryDrawer';
import WorkflowNodeLibrary from '../components/workflows/WorkflowNodeLibrary';
import WorkflowToolbar from '../components/workflows/WorkflowToolbar';
import { useWorkflows } from '../hooks/useWorkflows';
import { Logger } from '../../shared/logger';
import { latestWorkflowRun, useWorkflowStore } from '../stores/workflowStore';
import { EditorGrid, EditorLayout } from '../styles/Workflows.styles';

const log = new Logger('renderer/pages/Workflows');

/** Renders the `/workflows` route. */
export default function Workflows() {
  const { t } = useTranslation();
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryLayout, setLibraryLayout] = useState<'vertical' | 'horizontal'>('vertical');
  const [libraryCollapsed, setLibraryCollapsed] = useState({ vertical: false, horizontal: false });
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveAsOpen, setSaveAsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmNewOpen, setConfirmNewOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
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
    browseInput,
    browseOutput,
    updateSettings,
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

  const settings = activeDefinition?.settings ?? DEFAULT_WORKFLOW_SETTINGS;

  const openSave = () => {
    setSaveName(activeDefinition?.name ?? '');
    setSaveOpen(true);
  };

  const confirmSave = async () => {
    const trimmed = saveName.trim();
    if (!trimmed) return;
    log.info('Saving workflow', trimmed);
    renameWorkflow(trimmed);
    const saved = await saveWorkflow();
    if (saved) setSaveOpen(false);
  };

  const openSaveAs = () => {
    setSaveAsName(activeDefinition?.name ?? '');
    setSaveAsOpen(true);
  };

  const confirmSaveAs = async () => {
    log.info('Saving workflow as', saveAsName);
    const saved = await saveWorkflowAs(saveAsName);
    if (saved) setSaveAsOpen(false);
  };

  const handleNew = () => {
    if (isDirty) {
      setConfirmNewOpen(true);
      return;
    }
    newWorkflow();
    setLibraryOpen(false);
  };

  const confirmNew = () => {
    newWorkflow();
    setLibraryOpen(false);
    setConfirmNewOpen(false);
  };

  return (
    <PageContainer title={t('workflows.title')} icon={<FontAwesomeIcon icon={faDiagramProject} />} paper={false} fill>
      <EditorLayout>
        <WorkflowToolbar
          issueCount={validationIssues.length}
          isDirty={isDirty}
          hasDefinition={!!activeDefinition}
          onNew={handleNew}
          onOpenLibrary={() => setLibraryOpen(true)}
          onSave={openSave}
          onSaveAs={openSaveAs}
          onDuplicate={() => activeDefinition && void duplicateWorkflow(activeDefinition.id)}
          onDelete={() => activeDefinition && void deleteWorkflow(activeDefinition.id)}
          onImport={() => void importWorkflow()}
          onExport={() => activeDefinition && void exportWorkflow(activeDefinition.id)}
          onSelectInput={() => void selectInput()}
          onSettings={() => setSettingsOpen(true)}
          onRun={run}
          isRunning={isRunning}
          onCancel={() => latestRun && void cancel(latestRun.runId)}
        />
        <EditorGrid $collapsed={libraryLayout === 'vertical' && libraryCollapsed.vertical} $layout={libraryLayout}>
          <WorkflowNodeLibrary
            layout={libraryLayout}
            collapsed={libraryCollapsed[libraryLayout]}
            onToggleCollapsed={() => setLibraryCollapsed((current) => ({ ...current, [libraryLayout]: !current[libraryLayout] }))}
            onToggleLayout={() => setLibraryLayout(libraryLayout === 'vertical' ? 'horizontal' : 'vertical')}
          />
          <ReactFlowProvider>
            <WorkflowCanvas />
          </ReactFlowProvider>
        </EditorGrid>
        <WorkflowDetailPanel
          onCancel={(runId) => void cancel(runId)}
          onRerun={() => void rerun()}
          onProbeInput={(path) => void probeInput(path)}
          onSelectRuntimeInput={() => void selectRuntimeInput()}
          onBrowseInput={browseInput}
          onBrowseOutput={browseOutput}
        />
      </EditorLayout>
      <WorkflowLibraryDrawer open={libraryOpen} onClose={() => setLibraryOpen(false)} />
      <ConfirmDialog
        open={confirmNewOpen}
        title={t('workflows.confirmNewTitle')}
        message={t('workflows.confirmNewMessage')}
        confirmLabel={t('workflows.confirmNewConfirm')}
        cancelLabel={t('workflows.cancel')}
        onClose={() => setConfirmNewOpen(false)}
        onConfirm={confirmNew}
      />
      <Dialog
        data-testid="workflow-save-dialog"
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        aria-labelledby="workflow-save-title"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle id="workflow-save-title">{t('workflows.saveTitle')}</DialogTitle>
        <DialogContent>
          <FormField label={t('workflows.fields.name')}>
            {(id) => (
              <TextField
                id={id}
                fullWidth
                size="small"
                value={saveName}
                onChange={(event) => setSaveName(event.target.value)}
                slotProps={{ htmlInput: { 'data-testid': 'workflow-save-name' } }}
              />
            )}
          </FormField>
        </DialogContent>
        <DialogActions>
          <Button data-testid="workflow-save-cancel" onClick={() => setSaveOpen(false)}>
            {t('workflows.cancel')}
          </Button>
          <Button data-testid="workflow-save-confirm" variant="contained" onClick={() => void confirmSave()} disabled={!saveName.trim()}>
            {t('workflows.save')}
          </Button>
        </DialogActions>
      </Dialog>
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
          <FormField label={t('workflows.fields.name')}>
            {(id) => (
              <TextField
                id={id}
                fullWidth
                size="small"
                value={saveAsName}
                onChange={(event) => setSaveAsName(event.target.value)}
                slotProps={{ htmlInput: { 'data-testid': 'workflow-save-as-name' } }}
              />
            )}
          </FormField>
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
      <Dialog
        data-testid="workflow-settings-dialog"
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        aria-labelledby="workflow-settings-title"
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle id="workflow-settings-title">{t('workflows.settingsTitle')}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} useFlexGap>
            <FormField label={t('workflows.fields.defaultBackend')} helperText={t('workflows.settingsHints.defaultBackend')}>
              {(id) => (
                <FormControl size="small" fullWidth>
                  <Select
                    id={id}
                    data-testid="workflow-settings-backend"
                    value={settings.defaultBackend}
                    onChange={(event: SelectChangeEvent) => updateSettings({ defaultBackend: event.target.value as WorkflowBackend })}
                  >
                    {WORKFLOW_BACKENDS.map((backend) => (
                      <MenuItem key={backend} value={backend}>
                        {backend}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            </FormField>
            <FormField label={t('workflows.fields.tempDirectoryMode')} helperText={t('workflows.settingsHints.tempDirectoryMode')}>
              {(id) => (
                <FormControl size="small" fullWidth>
                  <Select
                    id={id}
                    data-testid="workflow-settings-temp-mode"
                    value={settings.tempDirectoryMode}
                    onChange={(event: SelectChangeEvent) =>
                      updateSettings({ tempDirectoryMode: event.target.value as WorkflowSettings['tempDirectoryMode'] })
                    }
                  >
                    <MenuItem value="app-data">{t('workflows.tempDirectoryOption.appData')}</MenuItem>
                    <MenuItem value="system-temp">{t('workflows.tempDirectoryOption.systemTemp')}</MenuItem>
                  </Select>
                </FormControl>
              )}
            </FormField>
            <FormField label={t('workflows.fields.conflictPolicy')} helperText={t('workflows.settingsHints.conflictPolicy')}>
              {(id) => (
                <FormControl size="small" fullWidth>
                  <Select
                    id={id}
                    data-testid="workflow-settings-conflict-policy"
                    value={settings.conflictPolicy}
                    onChange={(event: SelectChangeEvent) =>
                      updateSettings({ conflictPolicy: event.target.value as WorkflowSettings['conflictPolicy'] })
                    }
                  >
                    <MenuItem value="overwrite">{t('workflows.conflictPolicyOption.overwrite')}</MenuItem>
                    <MenuItem value="unique-suffix">{t('workflows.conflictPolicyOption.uniqueSuffix')}</MenuItem>
                    <MenuItem value="prompt">{t('workflows.conflictPolicyOption.prompt')}</MenuItem>
                  </Select>
                </FormControl>
              )}
            </FormField>
            <FormField label={t('workflows.fields.keepIntermediateFiles')} helperText={t('workflows.settingsHints.keepIntermediateFiles')}>
              {(id) => (
                <Switch
                  checked={settings.keepIntermediateFiles}
                  onChange={(event) => updateSettings({ keepIntermediateFiles: event.target.checked })}
                  slotProps={{ input: { id, 'data-testid': 'workflow-settings-keep-intermediate' } }}
                />
              )}
            </FormField>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button data-testid="workflow-settings-close" onClick={() => setSettingsOpen(false)}>
            {t('workflows.close')}
          </Button>
        </DialogActions>
      </Dialog>
    </PageContainer>
  );
}
