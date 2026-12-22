/**
 * @fileoverview Guards the node library layout and its entrance animations.
 *
 * The library can sit next to the canvas as a vertical column or above it as
 * a horizontal strip, and each layout has a condensed and an expanded mode.
 * Switching layouts has to read as a move rather than a repaint, so the card
 * animates in from the side it arrives from and the node entries appear one
 * after another.
 */

import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme } from '../../../shared/theme/theme';
import {
  DetailContent,
  DetailPanel,
  DetailTabBar,
  EditorGrid,
  LibraryBody,
  LibraryCard,
  LibraryDragHandle,
  LibrarySection,
  PaletteItem,
  ToolbarCard,
} from '../Workflows.styles';

/** Every stylesheet rule Emotion emitted for the document. */
function allCss(): string {
  return Array.from(document.querySelectorAll('style'))
    .map((tag) => tag.textContent ?? '')
    .join('\n');
}

/** The CSS Emotion actually emitted for the given element's classes. */
function cssFor(element: HTMLElement): string {
  const classes = element.className.split(/\s+/).filter(Boolean);
  return allCss()
    .split('}')
    .filter((rule) => classes.some((name) => rule.includes(`.${name}`)))
    .join('}');
}

/** The keyframes block of the animation the given element runs. */
function keyframesFor(element: HTMLElement): string {
  const animation = cssFor(element).match(/animation:([\w-]+)/)?.[1] ?? '';
  const match = allCss().match(new RegExp(`@keyframes\\s*${animation}\\s*\\{[^@]*?\\}`));
  return match?.[0] ?? '';
}

/** Renders the library card in the given layout and returns its CSS. */
function cardCss(layout: 'vertical' | 'horizontal', collapsed = false): string {
  const { container } = render(
    <ThemeProvider theme={createAppTheme('light', 'ltr')}>
      <LibraryCard $layout={layout} $collapsed={collapsed} />
    </ThemeProvider>,
  );
  return cssFor(container.firstElementChild as HTMLElement);
}

/** Renders the editor grid in the given layout and returns its CSS. */
function gridCss(layout: 'vertical' | 'horizontal'): string {
  const { container } = render(
    <ThemeProvider theme={createAppTheme('light', 'ltr')}>
      <EditorGrid $layout={layout} />
    </ThemeProvider>,
  );
  return cssFor(container.firstElementChild as HTMLElement);
}

describe('Workflows node library layout', () => {
  it('lays the card out as a row in the horizontal layout', () => {
    expect(cardCss('vertical')).toContain('flex-direction:column');
    expect(cardCss('horizontal')).toContain('flex-direction:row');
  });

  it('pads the horizontal strip like the toolbar above it', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <ToolbarCard />
          <LibraryCard $layout="horizontal" />
          <LibraryCard $layout="horizontal" $collapsed />
        </>
      </ThemeProvider>,
    );
    const [toolbar, horizontal, condensed] = Array.from(container.children) as HTMLElement[];
    // The last padding declaration of a rule is the one the cascade applies.
    const paddingOf = (element: HTMLElement) => [...cssFor(element).matchAll(/padding:([^;]+)/g)].at(-1)?.[1];
    // The library strip sits under the toolbar, so both rows have to start
    // their content at the same inset.
    expect(paddingOf(horizontal)).toBe(paddingOf(toolbar));
    expect(paddingOf(condensed)).toBe(paddingOf(toolbar));
  });

  it('spaces the horizontal entries like the toolbar spaces its buttons', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <ToolbarCard />
          <LibrarySection $layout="horizontal" />
        </>
      </ThemeProvider>,
    );
    const [toolbar, section] = Array.from(container.children) as HTMLElement[];
    const gapOf = (element: HTMLElement) => cssFor(element).match(/gap:([^;]+)/)?.[1];
    expect(gapOf(section)).toBe(gapOf(toolbar));
  });

  it('places the canvas beside the library in the vertical layout', () => {
    expect(gridCss('vertical')).toContain('grid-template-columns:224px minmax(0, 1fr)');
    expect(gridCss('horizontal')).toContain('grid-template-columns:minmax(0, 1fr)');
  });

  it('animates the card in from the side it arrives from', () => {
    // The vertical library slides in from the side, the horizontal one drops
    // in from above.
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <LibraryCard $layout="vertical" />
          <LibraryCard $layout="horizontal" />
        </>
      </ThemeProvider>,
    );
    const [vertical, horizontal] = Array.from(container.children) as HTMLElement[];
    expect(keyframesFor(vertical)).toContain('translate3d(-6%');
    expect(keyframesFor(horizontal)).toContain('translate3d(0, -14%');
  });

  it('honours the reduced motion preference', () => {
    expect(allCss()).toContain('prefers-reduced-motion: reduce');
  });
});

describe('Workflows node library entries', () => {
  it('staggers the entrance of the node entries', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <PaletteItem $index={0}>first</PaletteItem>
          <PaletteItem $index={2}>third</PaletteItem>
        </>
      </ThemeProvider>,
    );
    const [first, third] = Array.from(container.children) as HTMLElement[];
    const firstDelay = Number(cssFor(first).match(/animation-delay:(\d+)/)?.[1] ?? '0');
    const thirdDelay = Number(cssFor(third).match(/animation-delay:(\d+)/)?.[1] ?? '0');
    expect(firstDelay).toBe(0);
    expect(thirdDelay).toBeGreaterThan(firstDelay);
  });

  it('replays the entrance in each layout', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <PaletteItem $layout="vertical">vertical</PaletteItem>
          <PaletteItem $layout="horizontal">horizontal</PaletteItem>
        </>
      </ThemeProvider>,
    );
    const [vertical, horizontal] = Array.from(container.children) as HTMLElement[];
    // The two layouts run different keyframes, so the browser restarts the
    // staggered entrance when the library changes layout.
    expect(keyframesFor(vertical)).not.toBe(keyframesFor(horizontal));
  });

  it('lays the palette body out as a row in the horizontal layout', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <LibraryBody $layout="horizontal" />
      </ThemeProvider>,
    );
    expect(cssFor(container.firstElementChild as HTMLElement)).toContain('flex-direction:row');
  });

  it('keeps the drag handle in every layout', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <LibraryDragHandle />
          <LibraryDragHandle $collapsed />
        </>
      </ThemeProvider>,
    );
    const [expanded, condensed] = Array.from(container.children) as HTMLElement[];
    const maxWidthOf = (element: HTMLElement) => cssFor(element).match(/max-width:([^;]+)/)?.[1];
    // The grip tells the user the entry can be dragged onto the canvas, so it
    // survives the layout switch. Only the condensed rail drops it.
    expect(maxWidthOf(expanded)).not.toBe('0');
    expect(maxWidthOf(condensed)).toBe('0');
  });
});

describe('Workflows detail card', () => {
  it('collapses the detail card body to nothing when minimized', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <DetailContent />
          <DetailContent $minimized />
        </>
      </ThemeProvider>,
    );
    const [expanded, minimized] = Array.from(container.children) as HTMLElement[];
    // The body collapses through a grid row, so the card shrinks to its
    // header without the card having to know the panel's height.
    expect(cssFor(expanded)).toContain('grid-template-rows:1fr');
    expect(cssFor(minimized)).toContain('grid-template-rows:0fr');
  });

  it('animates the collapse and honours the reduced motion preference', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <DetailContent $minimized />
      </ThemeProvider>,
    );
    const css = cssFor(container.firstElementChild as HTMLElement);
    expect(css).toContain('transition:grid-template-rows');
    expect(css).toContain('prefers-reduced-motion: reduce');
  });

  it('gives the minimized card the padding of a single row', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <DetailPanel />
          <DetailPanel $minimized />
        </>
      </ThemeProvider>,
    );
    const [expanded, minimized] = Array.from(container.children) as HTMLElement[];
    const paddingOf = (element: HTMLElement) => [...cssFor(element).matchAll(/padding:([^;]+)/g)].at(-1)?.[1];
    // The minimized card gives its padding back to the canvas.
    expect(paddingOf(minimized)).not.toBe(paddingOf(expanded));
    expect(Number.parseFloat(paddingOf(minimized) ?? '0')).toBeLessThan(Number.parseFloat(paddingOf(expanded) ?? '0'));
  });

  it('drops the header margin when the card is minimized', () => {
    const { container } = render(
      <ThemeProvider theme={createAppTheme('light', 'ltr')}>
        <>
          <DetailTabBar />
          <DetailTabBar $minimized />
        </>
      </ThemeProvider>,
    );
    const [expanded, minimized] = Array.from(container.children) as HTMLElement[];
    const marginOf = (element: HTMLElement) => Number.parseFloat(cssFor(element).match(/margin-bottom:([^;]+)/)?.[1] ?? '0');
    expect(marginOf(minimized)).toBe(0);
    expect(marginOf(expanded)).toBeGreaterThan(0);
  });
});
