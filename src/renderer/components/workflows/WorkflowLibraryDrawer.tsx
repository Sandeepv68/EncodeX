/** Drawer listing locally saved workflow definitions. */

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, IconButton, ListItemButton, ListItemText, Tooltip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCopy, faDownload, faFileExport, faFileImport, faFloppyDisk, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useWorkflows } from '../../hooks/useWorkflows';
import { formatTimeAgo } from '../../utils/relative-time';
import ConfirmDialog from '../ConfirmDialog';
import {
  DrawerActions,
  DrawerBody,
  DrawerHeader,
  DrawerTitle,
  LibraryActions,
  LibraryDrawer,
  LibraryList,
  LibraryRow,
} from '../../styles/Workflows.styles';
import type { WorkflowLibraryDrawerProps } from './Workflow.types';

/** Shows saved workflows and exposes library actions. */
export default function WorkflowLibraryDrawer({ open, onClose }: WorkflowLibraryDrawerProps) {
  const { t, i18n } = useTranslation();
  const now = Date.now();
  const [confirmNewOpen, setConfirmNewOpen] = useState(false);
  const {
    definitions,
    activeDefinition,
    isDirty,
    newWorkflow,
    saveWorkflow,
    loadWorkflow,
    duplicateWorkflow,
    deleteWorkflow,
    importWorkflow,
    exportWorkflow,
  } = useWorkflows();

  const handleNew = () => {
    if (isDirty) {
      setConfirmNewOpen(true);
      return;
    }
    newWorkflow();
    onClose();
  };

  return (
    <LibraryDrawer anchor="right" open={open} onClose={onClose} aria-label={t('workflows.libraryTitle')}>
      <DrawerHeader>
        <DrawerTitle component="h2" variant="h6">
          {t('workflows.libraryTitle')}
        </DrawerTitle>
        <IconButton size="small" onClick={onClose} aria-label={t('workflows.close')}>
          <FontAwesomeIcon icon={faXmark} />
        </IconButton>
      </DrawerHeader>
      <DrawerActions>
        <Button size="small" variant="outlined" startIcon={<FontAwesomeIcon icon={faPlus} />} onClick={handleNew}>
          {t('workflows.new')}
        </Button>
        <Button
          size="small"
          variant="outlined"
          startIcon={<FontAwesomeIcon icon={faFloppyDisk} />}
          onClick={() => void saveWorkflow()}
          disabled={!activeDefinition}
        >
          {t('workflows.save')}
        </Button>
        <Button size="small" variant="outlined" startIcon={<FontAwesomeIcon icon={faFileImport} />} onClick={() => void importWorkflow()}>
          {t('workflows.import')}
        </Button>
        <Button
          size="small"
          variant="outlined"
          startIcon={<FontAwesomeIcon icon={faFileExport} />}
          onClick={() => activeDefinition && void exportWorkflow(activeDefinition.id)}
          disabled={!activeDefinition}
        >
          {t('workflows.export')}
        </Button>
      </DrawerActions>
      <DrawerBody>
        <LibraryList>
          {definitions.map((definition) => (
            <LibraryRow key={definition.id} data-testid={`workflow-library-${definition.id}`}>
              <ListItemButton
                data-testid={`workflow-library-open-${definition.id}`}
                onClick={() => {
                  void loadWorkflow(definition.id);
                  onClose();
                }}
              >
                <ListItemText
                  slotProps={{ primary: { noWrap: true } }}
                  primary={
                    <Tooltip title={definition.name}>
                      <span>{definition.name}</span>
                    </Tooltip>
                  }
                  secondary={t('workflows.libraryUpdated', { time: formatTimeAgo(definition.updatedAt, now, i18n.language) })}
                />
              </ListItemButton>
              <LibraryActions>
                <IconButton size="small" aria-label={t('workflows.duplicate')} onClick={() => void duplicateWorkflow(definition.id)}>
                  <FontAwesomeIcon icon={faCopy} />
                </IconButton>
                <IconButton size="small" aria-label={t('workflows.delete')} onClick={() => void deleteWorkflow(definition.id)}>
                  <FontAwesomeIcon icon={faTrash} />
                </IconButton>
                <IconButton
                  size="small"
                  aria-label={t('workflows.exportDefinition', { name: definition.name })}
                  onClick={() => void exportWorkflow(definition.id)}
                >
                  <FontAwesomeIcon icon={faDownload} />
                </IconButton>
              </LibraryActions>
            </LibraryRow>
          ))}
        </LibraryList>
      </DrawerBody>
      <ConfirmDialog
        open={confirmNewOpen}
        title={t('workflows.confirmNewTitle')}
        message={t('workflows.confirmNewMessage')}
        confirmLabel={t('workflows.confirmNewConfirm')}
        cancelLabel={t('workflows.cancel')}
        onClose={() => setConfirmNewOpen(false)}
        onConfirm={() => {
          newWorkflow();
          setConfirmNewOpen(false);
          onClose();
        }}
      />
    </LibraryDrawer>
  );
}
