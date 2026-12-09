/** Drawer listing locally saved workflow definitions. */

import { useTranslation } from 'react-i18next';
import { Button, Drawer, IconButton, List, ListItemButton, ListItemText, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCopy, faDownload, faFileExport, faFileImport, faPlus, faTrash, faXmark } from '@fortawesome/free-solid-svg-icons';
import { useWorkflows } from '../../hooks/useWorkflows';
import { DrawerActions, DrawerHeader, LibraryActions, LibraryRow } from '../../styles/Workflows.styles';
import type { WorkflowLibraryDrawerProps } from './Workflow.types';

/** Shows saved workflows and exposes library actions. */
export default function WorkflowLibraryDrawer({ open, onClose }: WorkflowLibraryDrawerProps) {
  const { t } = useTranslation();
  const {
    definitions,
    activeDefinition,
    newWorkflow,
    saveWorkflow,
    loadWorkflow,
    duplicateWorkflow,
    deleteWorkflow,
    importWorkflow,
    exportWorkflow,
  } = useWorkflows();

  return (
    <Drawer anchor="right" open={open} onClose={onClose} aria-label={t('workflows.libraryTitle')}>
      <DrawerHeader>
        <Typography component="h2" variant="subtitle1">
          {t('workflows.libraryTitle')}
        </Typography>
        <IconButton size="small" onClick={onClose} aria-label={t('workflows.close')}>
          <FontAwesomeIcon icon={faXmark} />
        </IconButton>
      </DrawerHeader>
      <DrawerActions>
        <Button
          size="small"
          variant="outlined"
          startIcon={<FontAwesomeIcon icon={faPlus} />}
          onClick={() => {
            newWorkflow();
            onClose();
          }}
        >
          {t('workflows.new')}
        </Button>
        <Button size="small" variant="contained" onClick={() => void saveWorkflow()} disabled={!activeDefinition}>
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
      <List>
        {definitions.map((definition) => (
          <LibraryRow key={definition.id} data-testid={`workflow-library-${definition.id}`}>
            <ListItemButton
              data-testid={`workflow-library-open-${definition.id}`}
              onClick={() => {
                void loadWorkflow(definition.id);
                onClose();
              }}
            >
              <ListItemText primary={definition.name} secondary={t('workflows.libraryVersion', { version: definition.version })} />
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
      </List>
    </Drawer>
  );
}
