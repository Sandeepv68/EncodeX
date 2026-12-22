/**
 * @fileoverview Assistant message rendering plan details in conversation.
 */

import { List, ListItemText, Typography } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faListCheck, faWandMagicSparkles } from '@fortawesome/free-solid-svg-icons';
import type { CopilotAction, CopilotResult } from '../../../shared/copilot';
import type { AgentSkip } from '../../../shared/ai/agent';
import { useTranslation } from 'react-i18next';
import {
  ActionListItemIcon,
  ActionProviderBadge,
  ApplyNoteText,
  ApplyQueueButton,
  AssistantAlert,
  AssistantBody,
  AssistantWarningAlert,
  McpViewBlock,
  PlanListItem,
  RationaleListItemIcon,
  RoutedChip,
  SavingsText,
  SectionBlock,
  SectionHeading,
} from '../../styles/copilot/AssistantMessage.styles';
import type { AssistantMessageProps } from './types';
import ProviderIcon from './ProviderIcon';
import McpAppView from './McpAppView';
import PlanTargetSummary from './PlanTargetSummary';

export type { AssistantMessageProps };

/**
 * Renders a Copilot assistant response, including plan actions, results, skips,
 * rationale, MCP views, and the "add to queue" action when applicable.
 *
 * Shows error/notice alerts when provided and falls back to nothing when no plan exists.
 */
export default function AssistantMessage({
  plan,
  onAddToQueue,
  busy = false,
  error = null,
  notice = null,
  providerId = null,
}: AssistantMessageProps) {
  const { t } = useTranslation();

  if (error) {
    return (
      <AssistantAlert severity="error" variant="outlined">
        😅 {error}
      </AssistantAlert>
    );
  }

  if (notice) {
    return (
      <AssistantAlert severity="info" variant="outlined">
        ✨ {notice}
      </AssistantAlert>
    );
  }

  if (!plan) return null;

  const routingWarning = plan.routingWarningKey
    ? t(plan.routingWarningKey, { defaultValue: plan.routingWarning ?? plan.routingWarningKey })
    : plan.routingWarning;

  return (
    <AssistantBody data-testid="copilot-plan-summary">
      {plan.operation && (
        <RoutedChip
          size="small"
          label={`✨ ${t('copilot.routedAs', { operation: t(`copilot.op.${plan.operation}`) })}`}
          data-testid="copilot-routed-as"
        />
      )}
      {routingWarning && (
        <AssistantWarningAlert severity="warning" data-testid="copilot-routing-warning">
          {routingWarning}
        </AssistantWarningAlert>
      )}
      <SectionHeading variant="subtitle1" component="h2">
        {t('copilot.actionsTitle')}
      </SectionHeading>
      {plan.actions.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          😌 {t('copilot.noActions')}
        </Typography>
      ) : (
        <List dense disablePadding>
          {plan.actions.map((action: CopilotAction) => (
            <PlanListItem key={action.id} divider data-testid={`copilot-action-${action.id}`}>
              <ActionListItemIcon>
                <ActionProviderBadge data-testid="copilot-action-provider-badge">
                  <ProviderIcon providerId={providerId} size={20} />
                </ActionProviderBadge>
              </ActionListItemIcon>
              <ListItemText
                primary={action.input}
                secondary={
                  <>
                    {/*
                      The saving is only shown when the planner produced a size
                      estimate. Operations without one (remux, extract audio,
                      ...) used to report a hardcoded 0%, which reads as "this
                      saves nothing" rather than "this is not known".
                    */}
                    {action.estimatedSizeBytes !== undefined && (
                      <Typography component="span" variant="body2" color="text.secondary">
                        {t('copilot.savings', { pct: Math.round(action.estimatedSavings * 100) })}
                      </Typography>
                    )}
                    <SavingsText component="span" variant="body2" color="text.secondary">
                      {t('copilot.output', { output: action.output ?? '' })}
                    </SavingsText>
                    <PlanTargetSummary action={action} />
                  </>
                }
              />
            </PlanListItem>
          ))}
        </List>
      )}

      {plan.results.length > 0 && (
        <SectionBlock>
          <SectionHeading variant="subtitle1" component="h2">
            🎯 {t('copilot.resultsTitle')}
          </SectionHeading>
          <List dense disablePadding>
            {plan.results.map((result: CopilotResult, index: number) => (
              <PlanListItem key={`${result.input}-${index}`} data-testid="copilot-result">
                <ListItemText primary={result.input} secondary={result.summary ?? result.title ?? ''} />
              </PlanListItem>
            ))}
          </List>
        </SectionBlock>
      )}

      {plan.skips.length > 0 && (
        <SectionBlock>
          <SectionHeading variant="subtitle1" component="h2">
            ⏭️ {t('copilot.skipsTitle')}
          </SectionHeading>
          <List dense disablePadding>
            {plan.skips.map((skip: AgentSkip) => (
              <PlanListItem key={skip.input} data-testid="copilot-skip">
                <ListItemText primary={skip.input} secondary={skip.reason} />
              </PlanListItem>
            ))}
          </List>
        </SectionBlock>
      )}

      {plan.rationale.length > 0 && (
        <SectionBlock>
          <SectionHeading variant="subtitle1" component="h2">
            💡 {t('copilot.rationaleTitle')}
          </SectionHeading>
          <List dense disablePadding>
            {plan.rationale.map((line: string) => (
              <PlanListItem key={line} disableGutters>
                <RationaleListItemIcon>
                  <FontAwesomeIcon icon={faWandMagicSparkles} />
                </RationaleListItemIcon>
                <ListItemText primary={line} />
              </PlanListItem>
            ))}
          </List>
        </SectionBlock>
      )}

      {plan.views && plan.views.length > 0 && (
        <SectionBlock data-testid="copilot-mcp-views">
          {plan.views.map((view, index) => (
            <McpViewBlock key={`${view.viewId}:${index}`} $last={index === plan.views!.length - 1}>
              <McpAppView attachment={view} />
            </McpViewBlock>
          ))}
        </SectionBlock>
      )}

      {plan.actions.length > 0 && (
        <SectionBlock>
          <ApplyQueueButton
            variant="contained"
            size="small"
            startIcon={<FontAwesomeIcon icon={faListCheck} />}
            onClick={onAddToQueue}
            disabled={busy}
            data-testid="copilot-add-to-queue"
          >
            🚀 {t('copilot.addToQueue', { count: plan.actions.length })}
          </ApplyQueueButton>
          <ApplyNoteText variant="caption" color="text.secondary">
            {t('copilot.applyNote')}
          </ApplyNoteText>
        </SectionBlock>
      )}
    </AssistantBody>
  );
}
