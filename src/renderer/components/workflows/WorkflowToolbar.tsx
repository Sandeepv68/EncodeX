/** Action toolbar for the Workflows editor. */

import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCopy,
  faDownload,
  faFileCirclePlus,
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
import { IssueCountChip, ToolbarCard, ToolbarIconButton, ToolbarStatus, UnsavedChip } from '../../styles/Workflows.styles';
import TooltipIfEnabled from '../TooltipIfEnabled';
import type { WorkflowToolbarProps } from './Workflow.types';

/** Renders the primary Workflows actions and current validation badge. */
export default function WorkflowToolbar({
  issueCount,
  isDirty,
  hasDefinition,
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
    <ToolbarCard>
      <TooltipIfEnabled title={t('workflows.new')} placement="bottom">
        <ToolbarIconButton data-testid="workflow-new" size="small" aria-label={t('workflows.new')} onClick={onNew}>
          <FontAwesomeIcon icon={faPlus} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.openLibrary')} placement="bottom">
        <ToolbarIconButton data-testid="workflow-open-library" size="small" aria-label={t('workflows.openLibrary')} onClick={onOpenLibrary}>
          <FontAwesomeIcon icon={faFolderOpen} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.save')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-save"
          size="small"
          aria-label={t('workflows.save')}
          onClick={onSave}
          disabled={!hasDefinition}
        >
          <FontAwesomeIcon icon={faFloppyDisk} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.saveAs')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-save-as"
          size="small"
          aria-label={t('workflows.saveAs')}
          onClick={onSaveAs}
          disabled={!hasDefinition}
        >
          <FontAwesomeIcon icon={faFileCirclePlus} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.duplicate')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-duplicate"
          size="small"
          aria-label={t('workflows.duplicate')}
          onClick={onDuplicate}
          disabled={!hasDefinition}
        >
          <FontAwesomeIcon icon={faCopy} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.delete')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-delete"
          size="small"
          aria-label={t('workflows.delete')}
          onClick={onDelete}
          disabled={!hasDefinition}
        >
          <FontAwesomeIcon icon={faTrash} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.import')} placement="bottom">
        <ToolbarIconButton data-testid="workflow-import" size="small" aria-label={t('workflows.import')} onClick={onImport}>
          <FontAwesomeIcon icon={faUpload} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.export')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-export"
          size="small"
          aria-label={t('workflows.export')}
          onClick={onExport}
          disabled={!hasDefinition}
        >
          <FontAwesomeIcon icon={faDownload} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.selectInput')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-select-input"
          size="small"
          aria-label={t('workflows.selectInput')}
          onClick={onSelectInput}
          disabled={!hasDefinition}
        >
          <FontAwesomeIcon icon={faFolder} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.settings')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-settings"
          size="small"
          aria-label={t('workflows.settings')}
          onClick={onSettings}
          disabled={!hasDefinition}
        >
          <FontAwesomeIcon icon={faGear} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.run')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-run"
          size="small"
          aria-label={t('workflows.run')}
          onClick={() => onRun()}
          disabled={!hasDefinition || isRunning}
        >
          <FontAwesomeIcon icon={faPlay} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <TooltipIfEnabled title={t('workflows.cancelRun')} placement="bottom">
        <ToolbarIconButton
          data-testid="workflow-cancel-run"
          size="small"
          color="error"
          aria-label={t('workflows.cancelRun')}
          onClick={onCancel}
          disabled={!isRunning || !hasDefinition}
        >
          <FontAwesomeIcon icon={faXmark} />
        </ToolbarIconButton>
      </TooltipIfEnabled>
      <ToolbarStatus>
        <IssueCountChip
          data-testid="workflow-issue-count"
          size="small"
          color="error"
          label={t('workflows.issueCount', { count: issueCount })}
          aria-label={t('workflows.issueCount', { count: issueCount })}
        />
        {isDirty && (
          <UnsavedChip data-testid="workflow-unsaved" size="small" color="info" label={t('workflows.unsaved')} variant="outlined" />
        )}
      </ToolbarStatus>
    </ToolbarCard>
  );
}
