import { styled } from '@mui/material/styles';
import { Box, Stack, Typography } from '@mui/material';

/** One compatibility warning line in the warnings panel. @const WarningRow */
export const WarningRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'flex-start',
  gap: theme.spacing(1),
}));

/** One extraction-target row in the summary list. @const TargetRow */
export const TargetRow = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing(1),
}));

/** Target file name that grows to fill the free space of its row. @const FlexibleText */
export const FlexibleText = styled(Typography)({
  flex: 1,
});

/** Stack holding the new-folder name field and its destination preview. @const FolderFieldsStack */
export const FolderFieldsStack = styled(Stack)(({ theme }) => ({
  marginTop: theme.spacing(1),
}));

/**
 * Wrapper of one stream-kind group (title + scrollable stream table).
 *
 * `minWidth: 0` lets the group shrink inside the resizable workspace panel so
 * the table scrolls inside the card instead of flowing out of it.
 * @const StreamGroupBox
 */
export const StreamGroupBox = styled(Box)({
  minWidth: 0,
});

/**
 * Stack of the stream-kind groups. `minWidth: 0` keeps the stack shrinkable
 * inside the resizable workspace panel.
 * @const StreamGroupsStack
 */
export const StreamGroupsStack = styled(Stack)({
  minWidth: 0,
});
