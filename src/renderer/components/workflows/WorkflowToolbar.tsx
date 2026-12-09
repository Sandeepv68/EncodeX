/** Action toolbar for the Workflows editor. */

import { useTranslation } from 'react-i18next';
import { Button, Chip, TextField } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCopy,
  faDownload,
  faFloppyDisk,
  faFolder,
  faFolderOpen,
  faGear,
  faPlay,
  faPlus,
  faTrash,
  faUpload,
  faXmark,
} from '@fortawesome/free-solid-svg-icons';
import { IssueCountChip, ToolbarActionButton, ToolbarRow } from '../../styles/Workflows.styles';
import type { WorkflowToolbarProps } from './Workflow.types';

/** Renders the primary Workflows actions and current validation badge. */
export default function WorkflowToolbar({
  name,
  issueCount,
  isDirty,
  hasDefinition,
  onRename,
  onNew,
  onOpenLibrary,
  onSave,
  onSaveAs,
  onDuplicate,
  onDelete,
  onImport,
  onExport,
  onSelectInput,
  onSettings,
  onRun,
  isRunning,
  onCancel,
}: WorkflowToolbarProps) {
  const { t } = useTranslation();
  return (
    <ToolbarRow>
      <TextField
        data-testid="workflow-name"
        size="small"
        label={t('workflows.fields.name')}
        value={name}
        onChange={(event) => onRename(event.target.value)}
        disabled={!hasDefinition}
        slotProps={{ htmlInput: { 'data-testid': 'workflow-name-input' } }}
      />
      <ToolbarActionButton
        data-testid="workflow-new"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faPlus} />}
        onClick={onNew}
      >
        {t('workflows.new')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-open-library"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faFolderOpen} />}
        onClick={onOpenLibrary}
      >
        {t('workflows.openLibrary')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-save"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faFloppyDisk} />}
        onClick={onSave}
        disabled={!hasDefinition}
      >
        {t('workflows.save')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-save-as"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faFloppyDisk} />}
        onClick={onSaveAs}
        disabled={!hasDefinition}
      >
        {t('workflows.saveAs')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-duplicate"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faCopy} />}
        onClick={onDuplicate}
        disabled={!hasDefinition}
      >
        {t('workflows.duplicate')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-delete"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faTrash} />}
        onClick={onDelete}
        disabled={!hasDefinition}
      >
        {t('workflows.delete')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-import"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faUpload} />}
        onClick={onImport}
      >
        {t('workflows.import')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-export"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faDownload} />}
        onClick={onExport}
        disabled={!hasDefinition}
      >
        {t('workflows.export')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-select-input"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faFolder} />}
        onClick={onSelectInput}
        disabled={!hasDefinition}
      >
        {t('workflows.selectInput')}
      </ToolbarActionButton>
      <ToolbarActionButton
        data-testid="workflow-settings"
        size="small"
        variant="outlined"
        startIcon={<FontAwesomeIcon icon={faGear} />}
        onClick={onSettings}
        disabled={!hasDefinition}
      >
        {t('workflows.settings')}
      </ToolbarActionButton>
      <Button
        data-testid="workflow-run"
        size="small"
        variant="contained"
        startIcon={<FontAwesomeIcon icon={faPlay} />}
        onClick={() => onRun()}
        disabled={!hasDefinition}
      >
        {t('workflows.run')}
      </Button>
      <Button
        data-testid="workflow-cancel-run"
        size="small"
        variant="outlined"
        color="error"
        startIcon={<FontAwesomeIcon icon={faXmark} />}
        onClick={onCancel}
        disabled={!isRunning || !hasDefinition}
      >
        {t('workflows.cancelRun')}
      </Button>
      <IssueCountChip
        data-testid="workflow-issue-count"
        size="small"
        color={issueCount > 0 ? 'error' : 'success'}
        label={t('workflows.issueCount', { count: issueCount })}
        aria-label={t('workflows.issueCount', { count: issueCount })}
      />
      {isDirty && <Chip data-testid="workflow-unsaved" size="small" label={t('workflows.unsaved')} variant="outlined" />}
    </ToolbarRow>
  );
}
