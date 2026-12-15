/**
 * @fileoverview Left-hand card grouping the node palette.
 */

import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight, faDiagramProject } from '@fortawesome/free-solid-svg-icons';
import {
  EditorPanel,
  LibraryHeader,
  LibraryHeaderGlyph,
  LibraryToggleButton,
  PanelTitle,
} from '../../styles/Workflows.styles';
import TooltipIfEnabled from '../TooltipIfEnabled';
import WorkflowNodePalette from './WorkflowNodePalette';
import type { WorkflowNodeLibraryProps } from './Workflow.types';

/** Shows draggable node kinds in one card. */
export default function WorkflowNodeLibrary({ collapsed, onToggleCollapsed }: WorkflowNodeLibraryProps) {
  const { t } = useTranslation();
  const toggleLabel = collapsed ? t('workflows.expandLibrary') : t('workflows.collapseLibrary');
  return (
    <EditorPanel role="complementary" aria-label={t('workflows.libraryPanelLabel')} $collapsed={collapsed}>
      <LibraryHeader $collapsed={collapsed}>
        {collapsed ? (
          <LibraryHeaderGlyph aria-hidden="true">
            <FontAwesomeIcon icon={faDiagramProject} />
          </LibraryHeaderGlyph>
        ) : (
          <PanelTitle variant="h2">{t('workflows.libraryPanelTitle')}</PanelTitle>
        )}
        <TooltipIfEnabled title={toggleLabel} placement="right">
          <LibraryToggleButton
            size="small"
            data-testid="workflow-library-toggle"
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            onClick={onToggleCollapsed}
          >
            <FontAwesomeIcon icon={collapsed ? faChevronRight : faChevronLeft} />
          </LibraryToggleButton>
        </TooltipIfEnabled>
      </LibraryHeader>
      <WorkflowNodePalette embedded collapsed={collapsed} />
    </EditorPanel>
  );
}
