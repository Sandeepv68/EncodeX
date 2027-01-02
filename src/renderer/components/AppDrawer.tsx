/**
 * @fileoverview Application navigation drawer.
 *
 * Renders the persistent/sidebar navigation of the app by mapping the shared
 * NAV_ITEMS route table to MUI-styled list rows. Each row shows a page icon and
 * a localized label; the currently active route (matched against
 * `location.pathname`) is highlighted as selected. In the condensed (icon-only)
 * drawer the label is dropped and the row instead surfaces it as a tooltip on
 * hover/focus, so every row stays identifiable without widening the drawer.
 *
 * The drawer also surfaces live activity indicators ("blips") on the Convert,
 * Audio Extract, and Video Cut rows while a conversion/extraction/cut is
 * running, plus a count badge on the Batch Queue row showing the number of jobs
 * still outstanding (queued or running) across both the general batch queue and
 * the dedicated mux queue. Each indicator sits at the end of its
 * row in the expanded drawer and becomes a corner badge on the nav icon when
 * condensed. It ends with a divider and a footer holding the
 * {@link LanguageMenu} component and (on desktop) the drawer condense toggle so
 * the active language can be switched and the sidebar collapsed from the same
 * spot.
 *
 * Props (see {@link AppDrawerProps}):
 *  - isMobile: when true, tapping a nav row also fires `onNavigate` so the
 *    hosting layout can close a temporary (mobile) drawer.
 *  - onNavigate: callback invoked after a successful navigate on mobile.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useNavigationGuard } from '../NavigationGuardContext';
import { Tooltip } from '@mui/material';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { NAV_ITEMS } from '../../shared/app-constants';
import { QUEUE_STATUS } from '../../shared/media-options';
import { pageIcons } from '../pageIcons';
import { useConversionStore } from '../stores/conversionStore';
import { useAudioExtractStore } from '../stores/audioExtractStore';
import { useVideoCutStore } from '../stores/videoCutStore';
import { useQueueStore } from '../stores/queueStore';
import { useMuxQueueStore } from '../stores/muxQueueStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useWorkflowStore } from '../stores/workflowStore';
import { WORKFLOW_RUN_STATUS } from '../../shared/workflows/types';
import LanguageMenu from './LanguageMenu';
import NavJobPopover from './NavJobPopover';
import { recordAnalyticsEvent, setAnalyticsContext } from '../../shared/analytics/AnalyticsService';
import { createAnalyticsEvent } from '../../shared/analytics/events';
import { WORKFLOWS_PAGE_FLAG } from '../../shared/analytics/featureFlags';
import { basenameOrEmpty as basenameOf } from '../utils/path-utils';
import { callBridgeVoid } from '../utils/bridge-call';
import { useFeatureFlag } from '../hooks/useFeatureFlags';
import { isJobActive } from '../utils/queue-job-utils';
import type { AppDrawerProps, NavBlipId, NavJobPopoverContent, NavJobPopoverTab, NavJobPopoverTabId, NavJobQueueJob } from './types';
import type { ConversionProgress } from '../../shared/types';
import {
  DrawerDivider,
  NavList,
  NavScrollRegion,
  NavScrollHint,
  NavFooter,
  CondenseButton,
  NavItemButton,
  NavItemIcon,
  NavItemText,
  NavBlip,
  NavCountBadge,
  DrawerNav,
} from '../styles/AppDrawer.styles';

/**
 * Maps route paths from NAV_ITEMS to the i18n translation keys used for the
 * drawer labels (`nav.<key>`). The keys follow a camelCase convention that
 * differs from the URL segment names.
 * @const {Record<string, string>} navKeyMap
 */
const navKeyMap: Record<string, string> = {
  '/': 'dashboard',
  '/copilot': 'copilot',
  '/convert': 'convert',
  '/remux': 'remux',
  '/demux': 'demux',
  '/video-cut': 'cut',
  '/audio-extract': 'audio',
  '/image-compress': 'image',
  '/batch': 'batchQueue',
  '/workflows': 'workflows',
  '/media-info': 'mediaInfo',
  '/settings': 'settings',
  '/about': 'about',
  '/logs': 'logs',
  '/history': 'history',
};

/**
 * Delay (ms) after the pointer leaves the nav row or popover card before the
 * popover closes, so moving between the two does not cause flicker.
 * @const {number} POPOVER_CLOSE_DELAY_MS
 */
const POPOVER_CLOSE_DELAY_MS = 150;

/**
 * Stable empty progress map. The drawer reads the queue progress only while
 * the batch popover is open, and an empty map keeps the subscription from
 * waking the drawer on every progress tick.
 * @const {Record<string, ConversionProgress>} NO_QUEUE_PROGRESS
 */
const NO_QUEUE_PROGRESS: Record<string, ConversionProgress> = {};

function countQueueStatus(jobs: NavJobQueueJob[], status: string): number {
  return jobs.filter((job) => job.status === status).length;
}

/**
 * Renders the application navigation drawer.
 *
 * Iterates over the shared NAV_ITEMS table, producing a NavItemButton per
 * route. Clicking a row navigates to that route and, on mobile layouts, invokes
 * `onNavigate` so the parent can close the drawer. A row is marked selected
 * when its path exactly matches the current route. An animated NavBlip is
 * appended to the Convert row while `useConversionStore.isConverting` is true,
 * to the Audio Extract row while `useAudioExtractStore.isConverting` is true,
 * to the Video Cut row while `useVideoCutStore.isCutting` is true, and a red
 * count badge to the Batch Queue row while either the general batch queue or
 * the mux queue holds at least one active (queued or running) job, providing
 * at-a-glance activity feedback. The badge sums the outstanding work of both
 * queues, so it decrements as jobs finish and disappears once both drain
 * (completed jobs stay in the list for review).
 *
 * Condensed rows are wrapped in a tooltip carrying the same localized label the
 * expanded row shows inline; the tooltip is withheld while the row's job
 * popover is open, since that card already names the page and would otherwise
 * overlap it.
 *
 * @param {AppDrawerProps} props - Component props.
 * @param {boolean} props.isMobile - True when the drawer is rendered in a
 *   temporary/mobile mode; triggers `onNavigate` after each click.
 * @param {() => void} props.onNavigate - Callback to close the drawer after
 *   navigation on mobile.
 * @returns {JSX.Element} The navigation list, divider, and language menu.
 */
export default function AppDrawer({ isMobile, condensed, onToggleCondense, onNavigate }: AppDrawerProps) {
  const { navigate } = useNavigationGuard();
  const location = useLocation();
  const { t } = useTranslation();
  const workflowsEnabled = useFeatureFlag(WORKFLOWS_PAGE_FLAG, import.meta.env.DEV);
  const isConverting = useConversionStore((s) => s.isConverting);
  const convertInput = useConversionStore((s) => s.inputFile);
  const convertProgress = useConversionStore((s) => s.progress);
  const convertPaused = useConversionStore((s) => s.isPaused);
  const isExtractingAudio = useAudioExtractStore((s) => s.isConverting);
  const audioInput = useAudioExtractStore((s) => s.input);
  const audioProgress = useAudioExtractStore((s) => s.progress);
  const audioPaused = useAudioExtractStore((s) => s.isPaused);
  const isCutting = useVideoCutStore((s) => s.isCutting);
  const cutInput = useVideoCutStore((s) => s.input);
  const cutProgress = useVideoCutStore((s) => s.progress);
  const activeRun = useWorkflowStore((s) =>
    Object.values(s.runs).find((run) => run.status === WORKFLOW_RUN_STATUS.QUEUED || run.status === WORKFLOW_RUN_STATUS.RUNNING),
  );
  const queueJobs = useQueueStore((s) => s.jobs);
  const muxQueueJobs = useMuxQueueStore((s) => s.jobs);
  const muxQueueConcurrency = useMuxQueueStore((s) => s.concurrency);
  const [popoverBlip, setPopoverBlip] = useState<NavBlipId>(null);
  // The queue progress maps change several times per second while a job runs.
  // The drawer is mounted app-wide, so it must not subscribe to them: it would
  // re-render the whole navigation on every tick. They are only read while the
  // batch popover is open, so the subscription is scoped to that.
  const batchPopoverOpen = popoverBlip === 'batch';
  const queueProgress = useQueueStore((s) => (batchPopoverOpen ? s.progress : NO_QUEUE_PROGRESS));
  const muxProgress = useMuxQueueStore((s) => (batchPopoverOpen ? s.progress : NO_QUEUE_PROGRESS));
  const batchJobCount = useMemo(
    () => queueJobs.filter(isJobActive).length + muxQueueJobs.filter(isJobActive).length,
    [queueJobs, muxQueueJobs],
  );
  const queueConcurrency = useSettingsStore((s) => s.queueConcurrency);

  const buildQueueContent = useCallback(
    (
      jobs: NavJobQueueJob[],
      progressMap: Record<string, ConversionProgress>,
      statsKey: string,
      concurrency?: number,
    ): NavJobPopoverContent => {
      const active = jobs.find((job) => job.status === QUEUE_STATUS.RUNNING) ?? jobs.find(isJobActive);
      const snapshot = active ? progressMap[active.id] : undefined;
      return {
        title: t('nav.batchQueue'),
        status: t(statsKey, {
          queued: countQueueStatus(jobs, QUEUE_STATUS.QUEUED),
          running: countQueueStatus(jobs, QUEUE_STATUS.RUNNING),
          done: countQueueStatus(jobs, QUEUE_STATUS.DONE),
          failed: countQueueStatus(jobs, QUEUE_STATUS.ERROR),
        }),
        fileName: active ? basenameOf(active.input) : '',
        progress: active
          ? {
              percent: active.progress,
              time: snapshot?.time ?? '',
              speed: snapshot?.speed ?? '',
              eta: snapshot?.eta ?? '',
            }
          : null,
        paused: active?.paused,
        input: active?.input ?? '',
        jobId: active?.id,
        parallel: concurrency && concurrency > 1 ? concurrency : undefined,
        pendingThumbnails: jobs.filter((job) => job.status === QUEUE_STATUS.QUEUED).map((job) => job.input),
      };
    },
    [t],
  );

  const batchTabs = useMemo<NavJobPopoverTab[]>(
    () =>
      batchJobCount === 0
        ? []
        : [
            {
              id: 'general',
              label: t('muxQueue.tabGeneral'),
              count: queueJobs.length,
              content: buildQueueContent(queueJobs, queueProgress, 'batchQueue.stats', queueConcurrency),
            },
            {
              id: 'mux',
              label: t('muxQueue.tabMux'),
              count: muxQueueJobs.length,
              content: buildQueueContent(muxQueueJobs, muxProgress, 'muxQueue.stats', muxQueueConcurrency),
            },
          ],
    [batchJobCount, buildQueueContent, muxProgress, muxQueueConcurrency, muxQueueJobs, queueConcurrency, queueProgress, queueJobs, t],
  );

  const batchDefaultTab = useMemo<NavJobPopoverTabId>(
    () => (queueJobs.some(isJobActive) ? 'general' : muxQueueJobs.some(isJobActive) ? 'mux' : 'general'),
    [muxQueueJobs, queueJobs],
  );

  const [logsWindowOpen, setLogsWindowOpen] = useState(false);
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    callBridgeVoid(() => {
      cleanup = window.electronAPI?.onLogsWindowState?.(setLogsWindowOpen);
    }, 'onLogsWindowState');
    return () => cleanup?.();
  }, []);
  const [popoverAnchor, setPopoverAnchor] = useState<HTMLElement | null>(null);
  const closeTimer = useRef<number | null>(null);
  const navListRef = useRef<HTMLDivElement | null>(null);
  const [hasMoreNavItems, setHasMoreNavItems] = useState(false);
  const updateNavScrollHint = useCallback(() => {
    const node = navListRef.current;
    if (!node) return;
    setHasMoreNavItems(node.scrollTop + node.clientHeight < node.scrollHeight - 1);
  }, []);
  useEffect(() => {
    const node = navListRef.current;
    if (!node) return;
    updateNavScrollHint();
    window.addEventListener('resize', updateNavScrollHint);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updateNavScrollHint);
    observer?.observe(node);
    Array.from(node.children).forEach((child) => observer?.observe(child));
    return () => {
      window.removeEventListener('resize', updateNavScrollHint);
      observer?.disconnect();
    };
  });

  const cancelPendingClose = () => {
    if (closeTimer.current !== null) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const scheduleClose = () => {
    cancelPendingClose();
    closeTimer.current = window.setTimeout(() => {
      setPopoverBlip(null);
      setPopoverAnchor(null);
    }, POPOVER_CLOSE_DELAY_MS);
  };

  const closePopover = () => {
    cancelPendingClose();
    setPopoverBlip(null);
    setPopoverAnchor(null);
  };

  useEffect(() => {
    return () => {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  /**
   * Returns the visible activity blip id for a nav route, or null when that
   * page currently has no job to surface. Guards the popover so it only opens
   * while the corresponding blip is actually rendered.
   * @param {string} to - The route path from NAV_ITEMS.
   * @returns {NavBlipId} The visible blip id, or null.
   */
  const blipForRoute = (to: string): NavBlipId => {
    switch (to) {
      case '/convert':
        return isConverting ? 'convert' : null;
      case '/audio-extract':
        return isExtractingAudio ? 'audio' : null;
      case '/video-cut':
        return isCutting ? 'cut' : null;
      case '/workflows':
        return activeRun ? 'workflow' : null;
      case '/batch':
        return batchJobCount > 0 ? 'batch' : null;
      default:
        return null;
    }
  };

  /**
   * Opens the job popover when the pointer enters a live activity blip (or the
   * row receives keyboard focus); otherwise closes any open popover
   * immediately.
   *
   * Hover is intentionally bound to the blip itself rather than the whole nav
   * row, so brushing across the drawer while jobs run does not flash popovers;
   * only deliberately pointing at the flashing indicator opens one.
   *
   * Focus restores that come back from a MUI Modal overlay (e.g. dismissing the
   * window-close confirm dialog, which the dialog's focus trap sends back to the
   * previously focused nav row) are ignored: reopening the popover there would
   * leave its invisible Modal mounted forever (nothing ever blurs the row again)
   * and keep the app hidden from the accessibility tree.
   * @param {React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>} e - The mouse/focus event.
   * @param {string} to - The route path of the hovered/focused row.
   * @returns {void}
   */
  const openPopover = (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>, to: string) => {
    const blip = blipForRoute(to);
    if (!blip) {
      closePopover();
      return;
    }
    if (e.type === 'focus' && e.relatedTarget instanceof Element && e.relatedTarget.closest('.MuiModal-root') !== null) {
      return;
    }
    cancelPendingClose();
    setPopoverBlip(blip);
    setPopoverAnchor(e.currentTarget);
  };

  /**
   * Resolves the popover content for the active blip from the relevant store.
   * Returns null (nothing to render) when the blip is not set or its job has
   * already finished.
   * @returns {NavJobPopoverContent | null} The popover content, or null.
   */
  const popoverContent: NavJobPopoverContent | null = (() => {
    switch (popoverBlip) {
      case 'convert':
        return isConverting
          ? {
              title: t('nav.convert'),
              status: t('nav.blip.converting'),
              fileName: basenameOf(convertInput),
              progress: convertProgress,
              paused: convertPaused,
              input: convertInput ?? '',
            }
          : null;
      case 'audio':
        return isExtractingAudio
          ? {
              title: t('nav.audio'),
              status: t('nav.blip.extracting'),
              fileName: basenameOf(audioInput),
              progress: audioProgress,
              paused: audioPaused,
              input: audioInput ?? '',
            }
          : null;
      case 'cut':
        return isCutting
          ? {
              title: t('nav.cut'),
              status: t('nav.blip.cutting'),
              fileName: basenameOf(cutInput),
              progress: cutProgress,
              input: cutInput ?? '',
            }
          : null;
      case 'workflow':
        return activeRun
          ? {
              title: t('nav.workflows'),
              status: t('nav.blip.workflowRunning'),
              fileName: basenameOf(activeRun.runtimeInputPath ?? ''),
              progress: {
                percent: activeRun.progress ?? 0,
                time: '',
                speed: '',
                eta: '',
              },
              input: activeRun.runtimeInputPath ?? '',
              jobId: activeRun.runId,
            }
          : null;
      case 'batch':
        return null;
      default:
        return null;
    }
  })();

  return (
    <>
      <DrawerNav component="nav" aria-label={t('app.navigation')}>
        <NavScrollRegion $hasMore={hasMoreNavItems} data-testid="nav-scroll-region">
          <NavList ref={navListRef} onScroll={updateNavScrollHint} data-testid="nav-list">
            {NAV_ITEMS.filter((item) => !(logsWindowOpen && item.to === '/logs') && (workflowsEnabled || item.to !== '/workflows')).map(
              (item, index) => {
                const label = t(`nav.${navKeyMap[item.to]}`);
                // The job popover already names the page it is anchored to and pins to
                // the same edge of the drawer, so the row tooltip stands down while
                // that popover is open instead of stacking two cards on top of
                // each other.
                const tooltipTitle = condensed && !(popoverBlip !== null && blipForRoute(item.to) === popoverBlip) ? label : '';
                return (
                  <Tooltip key={item.to} title={tooltipTitle} placement="right">
                    <NavItemButton
                      $condensed={condensed}
                      data-testid={`nav-item-${item.to === '/' ? 'dashboard' : item.to.slice(1)}`}
                      selected={location.pathname === item.to}
                      $index={index}
                      onMouseLeave={scheduleClose}
                      onFocus={(e) => openPopover(e, item.to)}
                      onBlur={scheduleClose}
                      onClick={() => {
                        closePopover();
                        navigate(item.to);
                        // Journey anchor (D9): every interaction is attributed to the tool
                        // it happened in via the route badge stamped on subsequent events.
                        recordAnalyticsEvent(createAnalyticsEvent('tool_opened', { route: item.to }));
                        setAnalyticsContext({ route: item.to, jobKind: item.to === '/batch' ? 'batch' : undefined });
                        if (isMobile) onNavigate();
                      }}
                    >
                      <NavItemIcon $active={location.pathname === item.to} $condensed={condensed}>
                        {pageIcons[item.to]}
                      </NavItemIcon>
                      {!condensed && <NavItemText primary={label} />}
                      {item.to === '/convert' && isConverting && (
                        <NavBlip
                          $condensed={condensed}
                          aria-hidden="true"
                          data-testid="nav-convert-blip"
                          onMouseEnter={(e) => openPopover(e, item.to)}
                        />
                      )}
                      {item.to === '/audio-extract' && isExtractingAudio && (
                        <NavBlip
                          $condensed={condensed}
                          aria-hidden="true"
                          data-testid="nav-audio-extract-blip"
                          onMouseEnter={(e) => openPopover(e, item.to)}
                        />
                      )}
                      {item.to === '/video-cut' && isCutting && (
                        <NavBlip
                          $condensed={condensed}
                          aria-hidden="true"
                          data-testid="nav-video-cut-blip"
                          onMouseEnter={(e) => openPopover(e, item.to)}
                        />
                      )}
                      {item.to === '/workflows' && activeRun && (
                        <NavBlip
                          $condensed={condensed}
                          aria-hidden="true"
                          data-testid="nav-workflows-blip"
                          onMouseEnter={(e) => openPopover(e, item.to)}
                        />
                      )}
                      {item.to === '/batch' && batchJobCount > 0 && (
                        <NavCountBadge
                          $condensed={condensed}
                          data-testid="nav-batch-blip"
                          aria-label={t('batchQueue.badgeCount', { count: batchJobCount })}
                          onMouseEnter={(e) => openPopover(e, item.to)}
                        >
                          {batchJobCount}
                        </NavCountBadge>
                      )}
                    </NavItemButton>
                  </Tooltip>
                );
              },
            )}
          </NavList>
          {hasMoreNavItems && (
            <NavScrollHint data-testid="nav-scroll-hint" aria-hidden="true">
              <FontAwesomeIcon icon={faChevronDown} />
            </NavScrollHint>
          )}
        </NavScrollRegion>
        <DrawerDivider />
        <NavFooter>
          {!isMobile && (
            <Tooltip title={t(condensed ? 'app.expand' : 'app.condense')}>
              <CondenseButton
                data-testid="drawer-condense-button"
                aria-label={t(condensed ? 'app.expand' : 'app.condense')}
                onClick={onToggleCondense}
              >
                <FontAwesomeIcon icon={condensed ? faChevronRight : faChevronLeft} />
              </CondenseButton>
            </Tooltip>
          )}
          <LanguageMenu condensed={condensed} />
        </NavFooter>
      </DrawerNav>
      <NavJobPopover
        active={popoverBlip}
        anchorEl={popoverAnchor}
        onClose={closePopover}
        content={popoverContent}
        tabs={popoverBlip === 'batch' ? batchTabs : null}
        defaultTab={batchDefaultTab}
        onMouseEnter={cancelPendingClose}
        onMouseLeave={scheduleClose}
        onFocus={cancelPendingClose}
        onClick={cancelPendingClose}
      />
    </>
  );
}
