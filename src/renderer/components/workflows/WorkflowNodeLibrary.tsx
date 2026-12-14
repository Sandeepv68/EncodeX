/** Left-hand card grouping the node palette and stage list. */

import { useTranslation } from 'react-i18next';
import { EditorPanel, LibraryDivider } from '../../styles/Workflows.styles';
import WorkflowNodePalette from './WorkflowNodePalette';
import WorkflowStageList from './WorkflowStageList';

/** Combines draggable node kinds and stages into one card. */
export default function WorkflowNodeLibrary() {
  const { t } = useTranslation();
  return (
    <EditorPanel role="complementary" aria-label={t('workflows.libraryPanelLabel')}>
      <WorkflowNodePalette embedded />
      <LibraryDivider />
      <WorkflowStageList embedded />
    </EditorPanel>
  );
}
