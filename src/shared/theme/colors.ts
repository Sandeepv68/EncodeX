/**
 * @fileoverview Theme palette definitions and shared color constants.
 *
 * This module is the single source of truth for the color system used by the
 * MUI theme (see theme.ts). It defines:
 *  - `ThemeDefinition`, the shape of one selectable theme palette.
 *  - `THEMES`, the registry of all built-in palettes (light, ocean, sunset,
 *    forest, lavender, rose, slate, dark, plus a dark variant of every accent
 *    theme). Light themes all share the 'light' color mode but differ in their
 *    accent colors, text colors, borders, and subtle background tints; the
 *    'dark' theme and the `*-dark` accent variants use the 'dark' color mode.
 *  - `getTheme()` / `isThemeId()` helpers to look palettes up by id and to
 *    validate unknown ids (e.g. values read back from localStorage).
 *  - `COLORS`, the semantic colors shared across every theme (info/error/
 *    success/warning, log console colors, video player colors, alert colors).
 *  - `HISTOGRAM_COLORS` / `OVERLAY_COLORS` / `TIMELINE_COLORS` /
 *    `TITLEBAR_COLORS`, the fixed component-level colors that stay identical
 *    across every theme.
 *  - `SHADOWS(theme)`, the shared CSS box-shadow factory for light and dark
 *    surfaces, sized with `theme.typography.pxToRem()`.
 */

import type { ThemeDefinition, ThemeId } from './types';
import type { Theme } from '@mui/material/styles';

export type { ThemeDefinition } from './types';

/**
 * Registry of all built-in theme palettes. Seven light themes (light, ocean,
 * sunset, forest, lavender, rose, slate) share the 'light' color mode with
 * distinct accent/border/tint colors, plus a neutral dark theme ('dark') and a
 * matching `*-dark` variant for each accent theme.
 * @const {readonly ThemeDefinition[]} THEMES
 */
export const THEMES: readonly ThemeDefinition[] = [
  {
    id: 'light',
    labelKey: 'settings.themes.light',
    mode: 'light',
    primary: '#0c8176',
    secondary: '#0dbfb0',
    background: { default: '#f5f5f5', paper: '#ffffff', drawer: '#ffffff' },
    text: { primary: '#1a1a2e', secondary: '#6b6b80' },
    border: '#e0e0e0',
    tint: { primary15: 'rgba(12,129,118,0.15)', primary25: 'rgba(12,129,118,0.25)' },
    input: {
      surface: '#fbfcfd',
      surfaceHover: '#f4f7f7',
      border: '#cfd6da',
      borderFocus: '#0c8176',
    },
    focusRing: 'rgba(12,129,118,0.4)',
    surfaceSubtle: 'rgba(12,129,118,0.06)',
    menu: { surface: '#ffffff' },
  },
  {
    id: 'ocean',
    labelKey: 'settings.themes.ocean',
    mode: 'light',
    primary: '#1976d2',
    secondary: '#42a5f5',
    background: { default: '#f2f6fb', paper: '#ffffff', drawer: '#ffffff' },
    text: { primary: '#10243f', secondary: '#546e7a' },
    border: '#d5e1ef',
    tint: { primary15: 'rgba(25,118,210,0.15)', primary25: 'rgba(25,118,210,0.25)' },
    input: {
      surface: '#f7fafd',
      surfaceHover: '#eef4fb',
      border: '#c3d3e4',
      borderFocus: '#1976d2',
    },
    focusRing: 'rgba(25,118,210,0.4)',
    surfaceSubtle: 'rgba(25,118,210,0.06)',
    menu: { surface: '#ffffff' },
  },
  {
    id: 'sunset',
    labelKey: 'settings.themes.sunset',
    mode: 'light',
    primary: '#e65100',
    secondary: '#fb8c00',
    background: { default: '#fbf6f0', paper: '#ffffff', drawer: '#ffffff' },
    text: { primary: '#3a2416', secondary: '#7a6a5d' },
    border: '#f0e0d0',
    tint: { primary15: 'rgba(230,81,0,0.15)', primary25: 'rgba(230,81,0,0.25)' },
    input: {
      surface: '#fdf9f5',
      surfaceHover: '#faf1e8',
      border: '#e6d3c0',
      borderFocus: '#e65100',
    },
    focusRing: 'rgba(230,81,0,0.4)',
    surfaceSubtle: 'rgba(230,81,0,0.06)',
    menu: { surface: '#ffffff' },
  },
  {
    id: 'forest',
    labelKey: 'settings.themes.forest',
    mode: 'light',
    primary: '#2e7d32',
    secondary: '#66bb6a',
    background: { default: '#f2f7f1', paper: '#ffffff', drawer: '#ffffff' },
    text: { primary: '#16281a', secondary: '#546e57' },
    border: '#d9e6d7',
    tint: { primary15: 'rgba(46,125,50,0.15)', primary25: 'rgba(46,125,50,0.25)' },
    input: {
      surface: '#f7faf6',
      surfaceHover: '#eff6ed',
      border: '#cfe0cc',
      borderFocus: '#2e7d32',
    },
    focusRing: 'rgba(46,125,50,0.4)',
    surfaceSubtle: 'rgba(46,125,50,0.06)',
    menu: { surface: '#ffffff' },
  },
  {
    id: 'lavender',
    labelKey: 'settings.themes.lavender',
    mode: 'light',
    primary: '#7b1fa2',
    secondary: '#ab47bc',
    background: { default: '#f7f3fb', paper: '#ffffff', drawer: '#ffffff' },
    text: { primary: '#241338', secondary: '#6b5f7a' },
    border: '#e4d9ef',
    tint: { primary15: 'rgba(123,31,162,0.15)', primary25: 'rgba(123,31,162,0.25)' },
    input: {
      surface: '#faf8fc',
      surfaceHover: '#f4eef8',
      border: '#dcd2e6',
      borderFocus: '#7b1fa2',
    },
    focusRing: 'rgba(123,31,162,0.4)',
    surfaceSubtle: 'rgba(123,31,162,0.06)',
    menu: { surface: '#ffffff' },
  },
  {
    id: 'rose',
    labelKey: 'settings.themes.rose',
    mode: 'light',
    primary: '#c2185b',
    secondary: '#ec407a',
    background: { default: '#fbf3f6', paper: '#ffffff', drawer: '#ffffff' },
    text: { primary: '#33121f', secondary: '#7d6a72' },
    border: '#f0dbe4',
    tint: { primary15: 'rgba(194,24,91,0.15)', primary25: 'rgba(194,24,91,0.25)' },
    input: {
      surface: '#fdf8fa',
      surfaceHover: '#f9eef3',
      border: '#e6ccd8',
      borderFocus: '#c2185b',
    },
    focusRing: 'rgba(194,24,91,0.4)',
    surfaceSubtle: 'rgba(194,24,91,0.06)',
    menu: { surface: '#ffffff' },
  },
  {
    id: 'slate',
    labelKey: 'settings.themes.slate',
    mode: 'light',
    primary: '#455a64',
    secondary: '#78909c',
    background: { default: '#f3f5f6', paper: '#ffffff', drawer: '#ffffff' },
    text: { primary: '#1c2830', secondary: '#60757f' },
    border: '#dbe2e6',
    tint: { primary15: 'rgba(69,90,100,0.15)', primary25: 'rgba(69,90,100,0.25)' },
    input: {
      surface: '#f6f8f9',
      surfaceHover: '#eef1f3',
      border: '#c9d3d9',
      borderFocus: '#455a64',
    },
    focusRing: 'rgba(69,90,100,0.4)',
    surfaceSubtle: 'rgba(69,90,100,0.06)',
    menu: { surface: '#ffffff' },
  },
  {
    id: 'dark',
    labelKey: 'settings.themes.dark',
    mode: 'dark',
    primary: '#0c8176',
    secondary: '#0dbfb0',
    background: { default: '#0c0c0c', paper: '#1a1a1a', drawer: '#121212' },
    text: { primary: '#f0f0f0', secondary: '#a8a8a8' },
    border: '#2f2f2f',
    tint: { primary15: 'rgba(12,129,118,0.15)', primary25: 'rgba(12,129,118,0.25)' },
    input: {
      surface: '#212121',
      surfaceHover: '#2a2a2a',
      border: '#3a3a3a',
      borderFocus: '#0c8176',
    },
    focusRing: 'rgba(12,129,118,0.25)',
    surfaceSubtle: 'rgba(255, 255, 255, 0.04)',
    menu: { surface: '#262626' },
  },
  {
    id: 'ocean-dark',
    labelKey: 'settings.themes.oceanDark',
    mode: 'dark',
    primary: '#4dabf7',
    secondary: '#74c0fc',
    background: { default: '#0b1118', paper: '#141c24', drawer: '#0e151c' },
    text: { primary: '#e6f0fa', secondary: '#9fb3c8' },
    border: '#24303d',
    tint: { primary15: 'rgba(77,171,247,0.15)', primary25: 'rgba(77,171,247,0.25)' },
    input: {
      surface: '#171f27',
      surfaceHover: '#1d2833',
      border: '#2c3a47',
      borderFocus: '#4dabf7',
    },
    focusRing: 'rgba(77,171,247,0.25)',
    surfaceSubtle: 'rgba(77,171,247,0.08)',
    menu: { surface: '#1a232c' },
  },
  {
    id: 'sunset-dark',
    labelKey: 'settings.themes.sunsetDark',
    mode: 'dark',
    primary: '#ffb74d',
    secondary: '#ff8a65',
    background: { default: '#140f0a', paper: '#211812', drawer: '#17110c' },
    text: { primary: '#f8ede3', secondary: '#c4ac97' },
    border: '#3a2a1e',
    tint: { primary15: 'rgba(255,183,77,0.15)', primary25: 'rgba(255,183,77,0.25)' },
    input: {
      surface: '#241a13',
      surfaceHover: '#2d2118',
      border: '#40301f',
      borderFocus: '#ffb74d',
    },
    focusRing: 'rgba(255,183,77,0.25)',
    surfaceSubtle: 'rgba(255,183,77,0.08)',
    menu: { surface: '#261c14' },
  },
  {
    id: 'forest-dark',
    labelKey: 'settings.themes.forestDark',
    mode: 'dark',
    primary: '#81c784',
    secondary: '#a5d6a7',
    background: { default: '#0a120c', paper: '#131c15', drawer: '#0d150f' },
    text: { primary: '#e4f0e5', secondary: '#a2b8a5' },
    border: '#223228',
    tint: { primary15: 'rgba(129,199,132,0.15)', primary25: 'rgba(129,199,132,0.25)' },
    input: {
      surface: '#17211a',
      surfaceHover: '#1d2a20',
      border: '#2b3d30',
      borderFocus: '#81c784',
    },
    focusRing: 'rgba(129,199,132,0.25)',
    surfaceSubtle: 'rgba(129,199,132,0.08)',
    menu: { surface: '#1a241c' },
  },
  {
    id: 'lavender-dark',
    labelKey: 'settings.themes.lavenderDark',
    mode: 'dark',
    primary: '#ce93d8',
    secondary: '#e1bee7',
    background: { default: '#100c16', paper: '#1a1422', drawer: '#130e1a' },
    text: { primary: '#f0e8f7', secondary: '#b6a6c4' },
    border: '#2f263b',
    tint: { primary15: 'rgba(206,147,216,0.15)', primary25: 'rgba(206,147,216,0.25)' },
    input: {
      surface: '#20182a',
      surfaceHover: '#281f34',
      border: '#3a2f49',
      borderFocus: '#ce93d8',
    },
    focusRing: 'rgba(206,147,216,0.25)',
    surfaceSubtle: 'rgba(206,147,216,0.08)',
    menu: { surface: '#231b2e' },
  },
  {
    id: 'rose-dark',
    labelKey: 'settings.themes.roseDark',
    mode: 'dark',
    primary: '#f48fb1',
    secondary: '#f8bbd0',
    background: { default: '#150b10', paper: '#21131a', drawer: '#180d13' },
    text: { primary: '#fae8ef', secondary: '#c8a8b5' },
    border: '#3a2330',
    tint: { primary15: 'rgba(244,143,177,0.15)', primary25: 'rgba(244,143,177,0.25)' },
    input: {
      surface: '#271620',
      surfaceHover: '#301c28',
      border: '#422a38',
      borderFocus: '#f48fb1',
    },
    focusRing: 'rgba(244,143,177,0.25)',
    surfaceSubtle: 'rgba(244,143,177,0.08)',
    menu: { surface: '#2a1822' },
  },
  {
    id: 'slate-dark',
    labelKey: 'settings.themes.slateDark',
    mode: 'dark',
    primary: '#90a4ae',
    secondary: '#b0bec5',
    background: { default: '#0d1012', paper: '#171b1e', drawer: '#101416' },
    text: { primary: '#e7ecee', secondary: '#a4b0b6' },
    border: '#283034',
    tint: { primary15: 'rgba(144,164,174,0.15)', primary25: 'rgba(144,164,174,0.25)' },
    input: {
      surface: '#1b2024',
      surfaceHover: '#222a2e',
      border: '#323d43',
      borderFocus: '#90a4ae',
    },
    focusRing: 'rgba(144,164,174,0.25)',
    surfaceSubtle: 'rgba(144,164,174,0.08)',
    menu: { surface: '#1e2428' },
  },
];

/**
 * Looks up a theme definition by its id.
 * Returns the first palette (the 'light' theme) when no palette matches, so a
 * stale or unknown id never produces undefined.
 * @param {ThemeId} id - The theme id to look up.
 * @returns {ThemeDefinition} The matching theme definition, or the 'light'
 *   theme as a fallback.
 */
export function getTheme(id: ThemeId): ThemeDefinition {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

/**
 * Type guard that checks whether a value (e.g. a value read from
 * localStorage) is a valid registered theme id.
 * @param {string | null} value - The value to test; null is rejected.
 * @returns {boolean} True when `value` is a string matching a known theme id.
 */
export function isThemeId(value: string | null): value is ThemeId {
  return value !== null && THEMES.some((theme) => theme.id === value);
}

/**
 * Semantic colors shared across all themes. These are fixed brand/status
 * colors (info, error, success, warning), their 10% translucent tints, the
 * log console palette, the video player surface colors, and alert colors.
 * @const {Object} COLORS
 * @property {string} info - Info status color.
 * @property {string} error - Error status color.
 * @property {string} success - Success status color.
 * @property {string} warning - Warning status color.
 * @property {Object} composer - Surfaces of the Copilot composer's attachment
 *   cards (`cardLight` for light themes, `cardDark` for the dark theme).
 * @property {Object} tint - 10% translucent tints for error/warning/info.
 * @property {string} tint.error10 - Error color at 10% opacity.
 * @property {string} tint.warning10 - Warning color at 10% opacity.
 * @property {string} tint.info10 - Info color at 10% opacity.
 * @property {Object} log - Colors for the log console view.
 * @property {string} log.background - Log console background.
 * @property {string} log.text - Default log text color.
 * @property {string} log.muted - Muted log text color.
 * @property {string} log.debug - DEBUG level log color.
 * @property {string} log.info - INFO level log color.
 * @property {string} log.warn - WARN level log color.
 * @property {string} log.error - ERROR level log color.
 * @property {Object} player - Video player surface colors.
 * @property {string} player.background - Player backdrop color.
 * @property {string} player.control - Player control icon color.
 * @property {Object} alert - Material-UI alert palette colors.
 * @property {string} alert.info - Alert info color.
 * @property {string} alert.warning - Alert warning color.
 */
export const COLORS = {
  info: '#19689c',
  error: '#e74c3c',
  success: '#2ecc71',
  warning: '#f39c12',
  /**
   * Surfaces of the Copilot composer's attachment cards. The card is a sheet
   * of off-white grey paper that sits under the composer's white input field,
   * so its background is a shade off the input's paper rather than the paper
   * itself.
   */
  composer: {
    /** Light grey card surface in light themes. */
    cardLight: '#eeeeee',
    /** Slightly lifted grey card surface in the dark theme. */
    cardDark: '#26262a',
  },
  tint: {
    error10: 'rgba(231,76,60,0.1)',
    error45: 'rgba(231, 76, 60, 0.45)',
    error0: 'rgba(231, 76, 60, 0)',
    warning10: 'rgba(243,156,18,0.1)',
    info10: 'rgba(25,104,156,0.1)',
  },
  log: {
    background: '#1e1e1e',
    text: '#d4d4d4',
    muted: '#888888',
    debug: '#9e9e9e',
    info: '#4fc3f7',
    warn: '#ffa726',
    error: '#ef5350',
  },
  player: {
    background: '#000000',
    control: '#ffffff',
  },
  alert: {
    info: '#0288d1',
    warning: '#ed6c02',
  },
} as const;

/**
 * Fixed decorative colours for the Workflows editor. They stay the same in
 * every theme because they mark the run state of a node on the canvas rather
 * than belonging to the palette.
 * @const {Object} WORKFLOW_COLORS
 * @property {string} spinner - Golden yellow of the node run spinner.
 */
export const WORKFLOW_COLORS = {
  /** Golden yellow of the node run spinner and the spot inside it. */
  spinner: '#ffc107',
} as const;

/**
 * Channel colors for the Red/Green/Blue/Luma histogram charts in the Media Info
 * panel. They are intentionally fixed (material red/green/blue plus a neutral
 * grey for luma) so the charts read the same in every theme.
 * @const {Object} HISTOGRAM_COLORS
 * @property {string} red - Red channel color.
 * @property {string} green - Green channel color.
 * @property {string} blue - Blue channel color.
 * @property {string} luma - Luma channel color.
 */
export const HISTOGRAM_COLORS = {
  red: '#f44336',
  green: '#4caf50',
  blue: '#2196f3',
  luma: '#9e9e9e',
} as const;

/**
 * Translucent black/white overlay colors shared across components that sit on
 * top of media surfaces (timeline bubbles, trim handles, scroll shadows,
 * progress-bar stripes, move indicators). These are fixed so overlays render
 * identically in light and dark themes.
 * @const {Object} OVERLAY_COLORS
 */
export const OVERLAY_COLORS = {
  white: '#ffffff',
  white85: 'rgba(255, 255, 255, 0.85)',
  white90: 'rgba(255, 255, 255, 0.9)',
  white70: 'rgba(255, 255, 255, 0.7)',
  white30: 'rgba(255, 255, 255, 0.3)',
  white18: 'rgba(255, 255, 255, 0.18)',
  white03: 'rgba(255, 255, 255, 0.03)',
  white02: 'rgba(255, 255, 255, 0.02)',
  white0: 'rgba(255, 255, 255, 0)',
  black66: 'rgb(0 0 0 / 66%)',
  black70: 'rgba(0, 0, 0, 0.7)',
  black45: 'rgba(0, 0, 0, 0.45)',
  black25: 'rgba(0, 0, 0, 0.25)',
  black20: 'rgb(0 0 0 / 20%)',
  black04: 'rgba(0, 0, 0, 0.04)',
  black02: 'rgba(0, 0, 0, 0.02)',
  black0: 'rgba(0, 0, 0, 0)',
} as const;

/**
 * Video-timeline surface colors that don't map to the theme palette. The
 * light/dark background pair is shared by the track label panel and the ruler.
 * @const {Object} TIMELINE_COLORS
 * @property {string} labelPanelBackgroundLight - Label panel/ruler background (light).
 * @property {string} labelPanelBackgroundDark - Label panel/ruler background (dark).
 * @property {string} audioTrack - Audio track strip background gradient.
 * @property {string} markerBubbleBackgroundDark - Marker bubble background (dark).
 * @property {string} trackInfoBubbleBackgroundDark - Track info bubble background (dark).
 */
export const TIMELINE_COLORS = {
  labelPanelBackgroundLight: '#fafafa',
  labelPanelBackgroundDark: '#141414',
  audioTrack: 'linear-gradient(180deg, rgba(128, 157, 202, 0.45) 0%, rgba(128, 157, 202, 0.1) 100%)',
  markerBubbleBackgroundDark: 'rgba(97, 97, 97, 0.9)',
  trackInfoBubbleBackgroundDark: 'rgba(33, 33, 33, 0.95)',
} as const;

/**
 * Fixed colors for the custom frameless-window title bar (window controls).
 * @const {Object} TITLEBAR_COLORS
 * @property {string} closeBackground - Close button hover background (macOS red).
 */
export const TITLEBAR_COLORS = {
  closeBackground: '#d70000',
} as const;

/**
 * Fixed brand colors for the EncodeX wordmark. The accent stays the same in
 * every theme so the "X" always reads as the bright-blue brand highlight.
 * @const {Object} BRAND_COLORS
 * @property {string} wordmarkAccent - Accent color for the wordmark's "X".
 */
export const BRAND_COLORS = {
  wordmarkAccent: '#2196f3',
} as const;

/**
 * Colours for the Copilot aurora backdrop: the four morphing gradient blobs and
 * the tint set used by the sparkle field. They are fixed decorative colours that
 * stay the same across every theme.
 * @const {Object} AURORA_COLORS
 * @property {readonly string[]} blobs - Radial-gradient fills for the blobs.
 * @property {readonly string[]} sparkleTints - Fill colours for the sparkles.
 */
export const AURORA_COLORS = {
  blobs: [
    'radial-gradient(circle, rgba(66, 133, 244, 0.8) 0%, rgba(0, 0, 0, 0) 70%)',
    'radial-gradient(circle, rgba(168, 85, 247, 0.75) 0%, rgba(0, 0, 0, 0) 70%)',
    'radial-gradient(circle, rgba(236, 72, 153, 0.6) 0%, rgba(0, 0, 0, 0) 70%)',
    'radial-gradient(circle, rgba(6, 182, 212, 0.65) 0%, rgba(0, 0, 0, 0) 70%)',
  ],
  sparkleTints: ['#ffffff', '#a855f7', '#60a5fa', '#38bdf8'],
} as const;

/**
 * Brand / platform colors used for profile icons in the profile selector
 * dropdown. These are fixed brand colors that stay the same across every theme.
 */
export const PROFILE_ICON_COLORS = {
  youtube: '#FF0000',
  instagram: '#E4405F',
  tiktok: '#25F4EE',
  facebook: '#1877F2',
  x: '#000000',
  apple: '#6e6e73',
  appleTv: '#555555',
  android: '#3DDC84',
  playstation: '#003087',
  xbox: '#107C10',
  nintendo: '#E60012',
  mp4: '#1976D2',
  mkv: '#00897B',
  mov: '#7B1FA2',
  webm: '#00C853',
  avi: '#F57C00',
  mpeg: '#78909C',
  proRes: '#A3AAAE',
  dnxhr: '#9C27B0',
  cineform: '#2196F3',
  lossless: '#FF9800',
  hls: '#1565C0',
  dash: '#2E7D32',
  mp3: '#9E9E9E',
  aac: '#1976D2',
  opus: '#7C4DFF',
  vorbis: '#4CAF50',
  flac: '#FFC107',
  alac: '#9E9E9E',
  wav: '#1976D2',
  aiff: '#9C27B0',
  dolby: '#D32F2F',
  jpeg: '#1976D2',
  png: '#2E7D32',
  webp: '#00897B',
  avif: '#7B1FA2',
  tiff: '#F57C00',
  bmp: '#78909C',
  gif: '#E91E63',
  fallback: '#78909C',
} as const;

/**
 * Factory for shared CSS box-shadow strings on elevated surfaces, sized with
 * `theme.typography.pxToRem()` so they scale with the root font size.
 * SOFT_* are used for resting cards and panels, SOFT_HOVER_* for their hover
 * state, INSET_* for inner recessed surfaces, MENU_* for dropdown menus, and
 * POPOVER_* for floating popovers that need a soft drop shadow.
 * Light variants target light-mode surfaces, dark variants dark-mode surfaces.
 * @function SHADOWS
 * @param {Theme} theme - The MUI theme used to convert px to rem.
 * @returns {Object} Box-shadow strings keyed by surface variant.
 * @property {string} SOFT_LIGHT - Resting shadow for light surfaces.
 * @property {string} SOFT_DARK - Resting shadow for dark surfaces.
 * @property {string} SOFT_HOVER_LIGHT - Hover shadow for light surfaces.
 * @property {string} SOFT_HOVER_DARK - Hover shadow for dark surfaces.
 * @property {string} INSET_LIGHT - Inner recessed shadow for light surfaces.
 * @property {string} INSET_DARK - Inner recessed shadow for dark surfaces.
 * @property {string} MENU_LIGHT - Dropdown menu shadow for light themes.
 * @property {string} MENU_DARK - Dropdown menu shadow for dark themes.
 * @property {string} POPOVER_LIGHT - Soft floating shadow for light-mode popovers.
 * @property {string} POPOVER_DARK - Soft floating shadow for dark-mode popovers.
 */
export const SHADOWS = (theme: Theme) => ({
  SOFT_LIGHT: `${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(1)} ${theme.typography.pxToRem(2)} rgba(0, 0, 0, 0.04), ${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(2)} ${theme.typography.pxToRem(10)} rgba(0, 0, 0, 0.05)`,
  SOFT_DARK: `${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(1)} ${theme.typography.pxToRem(2)} rgba(0, 0, 0, 0.2), ${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(2)} ${theme.typography.pxToRem(8)} rgba(0, 0, 0, 0.15)`,
  SOFT_HOVER_LIGHT: `${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(2)} ${theme.typography.pxToRem(4)} rgba(0, 0, 0, 0.05), ${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(6)} ${theme.typography.pxToRem(18)} rgba(0, 0, 0, 0.08)`,
  SOFT_HOVER_DARK: `${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(2)} ${theme.typography.pxToRem(4)} rgba(0, 0, 0, 0.25), ${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(4)} ${theme.typography.pxToRem(14)} rgba(0, 0, 0, 0.2)`,
  INSET_LIGHT: `inset ${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(6)} ${theme.typography.pxToRem(4)} ${theme.typography.pxToRem(-2)} rgba(0, 0, 0, 0.1)`,
  INSET_DARK: `inset ${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(6)} ${theme.typography.pxToRem(4)} ${theme.typography.pxToRem(-2)} rgba(0, 0, 0, 0.35)`,
  MENU_LIGHT: `${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(6)} ${theme.typography.pxToRem(24)} rgba(0, 0, 0, 0.12)`,
  MENU_DARK: `${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(8)} ${theme.typography.pxToRem(28)} rgba(0, 0, 0, 0.5)`,
  POPOVER_LIGHT: `${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(6)} ${theme.typography.pxToRem(20)} ${theme.typography.pxToRem(-4)} rgba(0, 0, 0, 0.12), ${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(1)} ${theme.typography.pxToRem(3)} rgba(0, 0, 0, 0.06)`,
  POPOVER_DARK: `${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(8)} ${theme.typography.pxToRem(24)} ${theme.typography.pxToRem(-4)} rgba(0, 0, 0, 0.55), ${theme.typography.pxToRem(0)} ${theme.typography.pxToRem(1)} ${theme.typography.pxToRem(3)} rgba(0, 0, 0, 0.3)`,
});
