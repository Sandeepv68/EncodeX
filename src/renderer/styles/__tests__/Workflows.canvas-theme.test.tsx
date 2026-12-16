/**
 * @fileoverview Guards the Workflows canvas against React Flow's own theming.
 *
 * React Flow v13 paints its chrome with the CSS `light-dark()` function, which
 * resolves against the operating system preference rather than the palette the
 * user picked in Settings. Left alone, the dark app theme still rendered a
 * light canvas, a white minimap, white zoom controls, and a white card behind
 * the custom input and output nodes.
 *
 * These assertions read the CSS Emotion actually emitted for the canvas
 * surface, so a regression that drops one of the `--xy-*` bindings - or that
 * stops pinning `color-scheme` - fails here rather than in the shipped app.
 */

import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme } from '../../../shared/theme/theme';
import { CanvasSurface, NodeCard } from '../Workflows.styles';
import { WORKFLOW_RUN_STATUS } from '../../../shared/workflows/types';

/** The CSS Emotion emitted for the given element's classes. */
function cssFor(element: HTMLElement): string {
  const classes = element.className.split(/\s+/).filter(Boolean);
  return Array.from(document.querySelectorAll('style'))
    .map((tag) => tag.textContent ?? '')
    .join('\n')
    .split('}')
    .filter((rule) => classes.some((name) => rule.includes(`.${name}`)))
    .join('}');
}

/** Renders the canvas surface under the given theme and returns its CSS. */
function canvasCss(themeId: 'light' | 'dark'): string {
  const { container } = render(
    <ThemeProvider theme={createAppTheme(themeId, 'ltr')}>
      <CanvasSurface />
    </ThemeProvider>,
  );
  return cssFor(container.firstElementChild as HTMLElement);
}

describe('Workflows canvas theme bridge', () => {
  it('pins the canvas color scheme to the app theme', () => {
    expect(canvasCss('light')).toContain('color-scheme:light');
    expect(canvasCss('dark')).toContain('color-scheme:dark');
  });

  it('binds the React Flow surfaces to the app palette', () => {
    for (const themeId of ['light', 'dark'] as const) {
      const css = canvasCss(themeId);
      // Background, minimap, and zoom controls all follow the card surface.
      expect(css).toContain('--xy-background-color');
      expect(css).toContain('--xy-minimap-background-color');
      expect(css).toContain('--xy-controls-button-background-color');
      // The grid dots, the edges, and the connection handles follow the text.
      expect(css).toContain('--xy-background-pattern-color');
      expect(css).toContain('--xy-edge-stroke');
      expect(css).toContain('--xy-handle-background-color');
      // React Flow's built-in node card is dropped so the custom nodes own
      // their own surface.
      expect(css).toContain('--xy-node-background-color');
      expect(css).toContain('--xy-node-boxshadow-hover');
    }
  });

  it('drops the built-in node chrome the custom nodes replace', () => {
    const css = canvasCss('dark');
    expect(css).toContain('.react-flow__node-input');
    expect(css).toContain('.react-flow__node-output');
    expect(css).toContain('padding:0');
    expect(css).toContain('width:auto');
  });
});

/** Renders a node card under the given theme and returns its emitted CSS. */
function nodeCardCss(props: {
  $hasIssue?: boolean;
  $selected?: boolean;
  $status?: (typeof WORKFLOW_RUN_STATUS)[keyof typeof WORKFLOW_RUN_STATUS];
}): string {
  const { container } = render(
    <ThemeProvider theme={createAppTheme('light', 'ltr')}>
      <NodeCard {...props}>node</NodeCard>
    </ThemeProvider>,
  );
  return cssFor(container.firstElementChild as HTMLElement);
}

describe('Workflows node card glow', () => {
  it('glows an errored node inward with the danger colour', () => {
    const theme = createAppTheme('light', 'ltr');
    const danger = theme.palette.error.main;
    for (const props of [{ $hasIssue: true }, { $status: WORKFLOW_RUN_STATUS.FAILED }]) {
      const css = nodeCardCss(props);
      expect(css).toContain('box-shadow');
      expect(css).toContain('inset');
      expect(css.toLowerCase()).toContain(danger.toLowerCase());
    }
  });

  it('leaves a healthy node without an inward glow', () => {
    const css = nodeCardCss({ $status: WORKFLOW_RUN_STATUS.QUEUED });
    expect(css).not.toContain('inset');
  });

  it('glows a selected node inward with the selection colour', () => {
    const theme = createAppTheme('light', 'ltr');
    const selection = theme.palette.primary.main;
    const css = nodeCardCss({ $selected: true });
    expect(css).toContain('inset');
    expect(css.toLowerCase()).toContain(selection.toLowerCase());
  });
});
