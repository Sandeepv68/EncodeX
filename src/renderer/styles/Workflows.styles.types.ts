import type { WorkflowRunStatus } from '../../shared/workflows/types';

/** Style props for workflow status visuals, including selection and issue states. */
export interface WorkflowStatusProps {
  $status?: WorkflowRunStatus;
  $selected?: boolean;
  $hasIssue?: boolean;
}

/** Style props for workflow run detail rows that can display error styling. */
export interface RunDetailProps {
  $error?: boolean;
}
