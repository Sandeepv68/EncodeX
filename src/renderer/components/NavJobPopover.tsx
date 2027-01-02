/**
 * @fileoverview Hover/focus popover for the navigation drawer activity blips.
 *
 * Renders a compact card (via MUI Popover) describing the in-progress job on a
 * nav page: the page title, a localized status line (with an optional paused
 * tag), the source file basename, and a live progress bar. When the job's input
 * path is supplied in `content.input`, a small thumbnail of the source file is
 * lazily resolved through the shared preview cache and shown beside the text.
 * It is fully presentational - the host (AppDrawer) resolves the content from
 * the relevant store and hands it in via the `content` prop - so the popover
 * can be reused and unit-tested in isolation.
 *
 * The popover is anchored to the activity blip and is left-open while the
 * pointer rests on the blip, its nav row, or the card: the host drives `open`
 * via the `active` prop and forwards `onMouseEnter` / `onMouseLeave` to the
 * paper so the close can be deferred while the cursor is over the card. Escape
 * and focus-out close it through `onClose`.
 *
 * The full-screen Modal overlay MUI Popover mounts while open would otherwise
 * sit above the nav rows and steal their hover and click events (flickering the
 * popover and blocking navigation), so the overlay root and backdrop are set to
 * `pointer-events: none`; only the paper card itself stays interactive.
 *
 * Props (see {@link NavJobPopoverProps}):
 *  - active: the blip id the popover is open for, or null when closed.
 *  - anchorEl: the blip element the popover pins to.
 *  - onClose: closes the popover.
 *  - content: resolved title / status / fileName / progress / input, or null.
 *  - onMouseEnter / onMouseLeave: forwarded to the popover paper.
 */

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tab, Typography } from '@mui/material';
import ProgressBar from './ProgressBar';
import { getPreviewThumbnail, getResolvedPreviewThumbnail } from '../utils/preview-cache';
import { basenameOrEmpty as basename } from '../utils/path-utils';
import type { NavJobPopoverContent, NavJobPopoverProps, NavJobPopoverTabId } from './types';
import {
  NavJobPopoverRoot,
  POPOVER_PAPER_PADDING,
  POPOVER_PAPER_WIDTH,
  PopoverArrow,
  PopoverBadges,
  PopoverBody,
  PopoverFileName,
  PopoverParallelBadge,
  PopoverPausedText,
  PopoverPile,
  PopoverPileCount,
  PopoverPileThumb,
  PopoverProgress,
  PopoverStatusRow,
  PopoverTabCount,
  PopoverTabLabel,
  PopoverTabs,
  PopoverTextColumn,
  PopoverThumb,
  PopoverTitle,
} from '../styles/NavJobPopover.styles';

/**
 * Lazily resolves a preview data URL for an input path through the shared
 * preview cache: a previously generated thumbnail (e.g. from the batch queue
 * card) seeds the first render synchronously, otherwise the image/video preview
 * IPC is called once per path. Audio files and other sources without a usable
 * preview resolve to `null`.
 *
 * Callers key this hook's component by the input path so that changing the
 * running job fully remounts the thumbnail (replaying its swap animation)
 * instead of briefly showing the previous file's preview against the new one.
 * @param {string} [input] - Absolute input path, or undefined when unknown.
 * @returns {string | null} The preview data URL, or null.
 */
function usePreviewSrc(input?: string): string | null {
  const [src, setSrc] = useState<string | null>(() => (input ? getResolvedPreviewThumbnail(input) : null));
  useEffect(() => {
    if (!input) {
      setSrc(null);
      return;
    }
    let cancelled = false;
    setSrc(getResolvedPreviewThumbnail(input));
    getPreviewThumbnail(input).then((dataUrl) => {
      if (!cancelled) setSrc(dataUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [input]);
  return src;
}

/**
 * Lazy-loaded thumbnail of the job's source file.
 * @param {string} [input] - Absolute input path, or undefined when unknown.
 * @returns {JSX.Element | null} The thumbnail image, or null.
 */
function Thumbnail({ input }: { input?: string }) {
  const src = usePreviewSrc(input);
  if (!src) return null;
  return <PopoverThumb src={src} alt="" data-testid="nav-job-popover-thumbnail" />;
}

/**
 * Width of one pile slot in px and the overlap to the previous slot; must match
 * `PopoverPileThumb` (32px slot, 10px overlap => 22px consumed per extra slot).
 * @const {number} PILE_SLOT_WIDTH
 * @const {number} PILE_SLOT_STEP
 */
const PILE_SLOT_WIDTH = 32;
const PILE_SLOT_STEP = PILE_SLOT_WIDTH - 10;

/**
 * Delay in ms added per pile slot position for the entrance animation, so pile
 * thumbnails slide in one after the other rather than all at once.
 * @const {number} PILE_SLOT_STAGGER_MS
 */
const PILE_SLOT_STAGGER_MS = 40;

/**
 * Horizontal space reserved for the "+N" count badge, in px, so a truncated pile
 * never overflows the card edge.
 * @const {number} PILE_COUNT_RESERVE
 */
const PILE_COUNT_RESERVE = 40;

/**
 * Largest number of pending-job thumbnails that fit on one row of the card. The
 * card content width is the fixed paper width minus its horizontal padding
 * (2 units of the 8px theme spacing); past the first slot each thumbnail
 * consumes only the non-overlapped step, and room for the "+N" badge is
 * reserved up front so the pile fills the row without overflowing.
 * @const {number} PILE_CAPACITY
 */
const PILE_CAPACITY = Math.max(
  1,
  Math.floor((POPOVER_PAPER_WIDTH - POPOVER_PAPER_PADDING * 8 * 2 - PILE_SLOT_WIDTH - PILE_COUNT_RESERVE) / PILE_SLOT_STEP) + 1,
);

/**
 * One slot in the overlapping pending-job thumbnail pile: a fixed-size rounded
 * box that holds the resolved preview (or a neutral placeholder while loading /
 * when the file has no usable preview), overlapping the previous slot. The
 * slot's entrance animation is staggered by its pile position (`index`) so new
 * thumbnails slide in one after the other as the batch advances.
 * @param {{ input: string, index: number }} props - The pending job's input
 *   path and its position in the pile.
 * @returns {JSX.Element} The pile thumbnail slot.
 */
function PileThumb({ input, index }: { input: string; index: number }) {
  const src = usePreviewSrc(input);
  return (
    <PopoverPileThumb $src={src} $delay={index * PILE_SLOT_STAGGER_MS} data-testid="nav-job-popover-pile-thumb" title={basename(input)} />
  );
}

function JobPreview({ content, showTitle = true }: { content: NavJobPopoverContent; showTitle?: boolean }) {
  const { t } = useTranslation();

  return (
    <>
      <PopoverArrow data-testid="nav-job-popover-arrow" />
      {showTitle && (
        <PopoverTitle variant="subtitle2" component="div">
          {content.title}
        </PopoverTitle>
      )}
      <PopoverBody>
        <Thumbnail key={content.input} input={content.input} />
        <PopoverTextColumn>
          <PopoverStatusRow>
            <Typography variant="caption" color="text.secondary" noWrap>
              {content.status}
            </Typography>
            <PopoverBadges>
              {content.parallel && content.parallel > 1 && (
                <PopoverParallelBadge title={t('nav.blip.parallel', { count: content.parallel })}>
                  {'\u00d7'}
                  {content.parallel}
                </PopoverParallelBadge>
              )}
              {content.paused && (
                <PopoverPausedText variant="caption" color="text.secondary">
                  {t('nav.blip.paused')}
                </PopoverPausedText>
              )}
            </PopoverBadges>
          </PopoverStatusRow>
          {content.fileName && (
            <PopoverFileName variant="caption" color="text.secondary" title={content.fileName} noWrap>
              {content.fileName}
            </PopoverFileName>
          )}
        </PopoverTextColumn>
      </PopoverBody>
      <PopoverProgress>
        {content.progress ? (
          <ProgressBar
            key={content.jobId ?? content.input}
            percent={content.progress.percent}
            time={content.progress.time}
            speed={content.progress.speed}
            eta={content.progress.eta}
            paused={content.paused}
            minimal
            shadowed
          />
        ) : (
          <Typography variant="caption" color="text.secondary">
            {t('nav.blip.starting')}
          </Typography>
        )}
      </PopoverProgress>
      {content.pendingThumbnails && content.pendingThumbnails.length > 0 && (
        <PopoverPile data-testid="nav-job-popover-pile">
          {content.pendingThumbnails.slice(0, PILE_CAPACITY).map((input, index) => (
            <PileThumb key={input} input={input} index={index} />
          ))}
          {content.pendingThumbnails.length > PILE_CAPACITY && (
            <PopoverPileCount variant="caption" color="text.secondary" data-testid="nav-job-popover-pile-count">
              +{content.pendingThumbnails.length - PILE_CAPACITY}
            </PopoverPileCount>
          )}
        </PopoverPile>
      )}
    </>
  );
}

/**
 * Renders a hover/focus popover for active navigation jobs.
 *
 * Displays a single job preview or tabbed previews (e.g. general/mux) anchored to a nav blip/row.
 * The host controls open state and close deferral via the forwarded mouse handlers.
 */
export default function NavJobPopover({
  active,
  anchorEl,
  onClose,
  content,
  tabs,
  defaultTab,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onClick,
}: NavJobPopoverProps) {
  const { t } = useTranslation();
  const initialTab = defaultTab ?? tabs?.[0]?.id ?? 'general';
  const [selectedTab, setSelectedTab] = useState<NavJobPopoverTabId>(initialTab);
  const previousActive = useRef(active);
  const activeContent = tabs?.length ? (tabs.find((tab) => tab.id === selectedTab)?.content ?? tabs[0].content) : content;
  const open = active !== null && Boolean(anchorEl) && Boolean(activeContent);

  useEffect(() => {
    if (previousActive.current !== active) {
      setSelectedTab(initialTab);
      previousActive.current = active;
    }
  }, [active, initialTab]);

  return (
    <NavJobPopoverRoot
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      disableAutoFocus
      disableEnforceFocus
      anchorOrigin={{ vertical: 'center', horizontal: 'right' }}
      transformOrigin={{ vertical: 'center', horizontal: 'left' }}
      slotProps={{
        paper: {
          onMouseEnter,
          onMouseLeave,
          onFocus,
          onClick,
          'data-testid': 'nav-job-popover',
        },
      }}
    >
      {activeContent && (
        <>
          {tabs && tabs.length > 0 && (
            <PopoverTabs
              value={selectedTab}
              onChange={(_event, value: NavJobPopoverTabId) => setSelectedTab(value)}
              aria-label={t('nav.batchQueue')}
              data-testid="nav-job-popover-tabs"
            >
              {tabs.map((tab) => (
                <Tab
                  key={tab.id}
                  value={tab.id}
                  data-testid={`nav-job-popover-tab-${tab.id}`}
                  label={
                    <PopoverTabLabel>
                      {tab.label}
                      <PopoverTabCount label={tab.count} size="small" data-testid={`nav-job-popover-tab-count-${tab.id}`} />
                    </PopoverTabLabel>
                  }
                />
              ))}
            </PopoverTabs>
          )}
          <JobPreview content={activeContent} showTitle={!tabs?.length} />
        </>
      )}
    </NavJobPopoverRoot>
  );
}
