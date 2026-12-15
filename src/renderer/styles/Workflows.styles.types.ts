import type { WorkflowRunStatus } from '../../shared/workflows/types';

export interface WorkflowStatusProps {
  $status?: WorkflowRunStatus;
  $selected?: boolean;
  $hasIssue?: boolean;
}

export interface RunDetailProps {
  $error?: boolean;
}
