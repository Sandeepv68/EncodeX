/**
 * @fileoverview Card grouping the node palette, in either layout.
 */

import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faChevronLeft, faChevronRight, faChevronUp, faColumns, faBars } from '@fortawesome/free-solid-svg-icons';
import { LibraryCard, LibraryHeader, LibraryHeaderActions, LibraryToggleButton, PanelTitle } from '../../styles/Workflows.styles';
import TooltipIfEnabled from '../TooltipIfEnabled';
import WorkflowNodePalette from './WorkflowNodePalette';
import type { WorkflowNodeLibraryProps } from './Workflow.types';

/** Shows draggable node kinds in one card. */
export default function WorkflowNodeLibrary({ layout, collapsed, onToggleCollapsed, onToggleLayout }: WorkflowNodeLibraryProps) {
  const { t } = useTranslation();
  const isVertical = layout === 'vertical';
  const toggleLabel = collapsed ? t('workflows.expandLibrary') : t('workflows.collapseLibrary');
  const layoutLabel = isVertical ? t('workflows.switchToHorizontalLayout') : t('workflows.switchToVerticalLayout');
  const collapseIcon = isVertical ? (collapsed ? faChevronRight : faChevronLeft) : collapsed ? faChevronDown : faChevronUp;
  return (
    <LibraryCard
      role="complementary"
      aria-label={t('workflows.libraryPanelLabel')}
      data-layout={layout}
      $collapsed={collapsed}
      $layout={layout}
    >
      <LibraryHeader $collapsed={collapsed} $layout={layout}>
        {!collapsed && <PanelTitle variant="h2">{t('workflows.libraryPanelTitle')}</PanelTitle>}
        <LibraryHeaderActions $layout={layout} $collapsed={collapsed}>
          <TooltipIfEnabled title={toggleLabel} placement={isVertical ? 'right' : 'bottom'}>
            <LibraryToggleButton
              size="small"
              $index={0}
              $layout={layout}
              data-testid="workflow-library-toggle"
              aria-label={toggleLabel}
              aria-expanded={!collapsed}
              onClick={onToggleCollapsed}
            >
              <FontAwesomeIcon icon={collapseIcon} />
            </LibraryToggleButton>
          </TooltipIfEnabled>
          <TooltipIfEnabled title={layoutLabel} placement={isVertical ? 'right' : 'bottom'}>
            <LibraryToggleButton
              size="small"
              $index={1}
              $layout={layout}
              data-testid="workflow-library-layout"
              aria-label={layoutLabel}
              onClick={onToggleLayout}
            >
              <FontAwesomeIcon icon={isVertical ? faBars : faColumns} />
            </LibraryToggleButton>
          </TooltipIfEnabled>
        </LibraryHeaderActions>
      </LibraryHeader>
      <WorkflowNodePalette embedded collapsed={collapsed} layout={layout} />
    </LibraryCard>
  );
}
