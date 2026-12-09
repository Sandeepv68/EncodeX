import type { WorkflowIssueCode, WorkflowRunStatus } from '../../shared/workflows/types';

export interface WorkflowStatusProps {
  $status?: WorkflowRunStatus;
  $selected?: boolean;
  $hasIssue?: boolean;
}

export interface KindBadgeProps {
  $code?: WorkflowIssueCode;
}

export interface RunDetailProps {
  $error?: boolean;
}
