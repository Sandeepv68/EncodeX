import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { MainContent, RouteContent } from '../App.styles';
import { PageBody } from '../PageContainer.styles';

const theme = createTheme();

function styleFor(element: HTMLElement): string {
  const classes = element.className.split(/\s+/).filter(Boolean);
  const css = Array.from(document.querySelectorAll('style'))
    .map((tag) => tag.textContent ?? '')
    .join('\n');
  return css
    .split('}')
    .filter((rule) => classes.some((name) => rule.includes(`.${name}`)))
    .join('\n');
}

describe('MainContent $flush', () => {
  it('keeps the normal bottom padding and margin by default', () => {
    const { container } = render(
      <ThemeProvider theme={theme}>
        <MainContent />
      </ThemeProvider>,
    );
    const el = container.querySelector('main') as HTMLElement;
    const style = getComputedStyle(el);
    expect(style.paddingBottom).toBe(theme.spacing(2));
    expect(style.marginBottom).toBe(theme.spacing(2));
  });

  it('removes the bottom padding and margin when flush', () => {
    const { container } = render(
      <ThemeProvider theme={theme}>
        <MainContent $flush />
      </ThemeProvider>,
    );
    const el = container.querySelector('main') as HTMLElement;
    const style = getComputedStyle(el);
    expect(style.paddingBottom).toBe('0px');
    expect(style.marginBottom).toBe('0px');
    expect(style.paddingTop).toBe(theme.spacing(2));
  });
});

describe('page scroll', () => {
  it('uses the main scroll container by default', () => {
    const { container } = render(
      <ThemeProvider theme={theme}>
        <MainContent />
        <RouteContent />
      </ThemeProvider>,
    );
    const main = container.querySelector('main') as HTMLElement;
    const route = container.querySelector('main + div') as HTMLElement;
    expect(styleFor(main)).toMatch(/overflow:\s*auto/);
    expect(styleFor(main)).toMatch(/min-height:\s*0(?:px)?/);
    expect(styleFor(route)).toMatch(/display:\s*flex/);
    expect(styleFor(route)).toMatch(/min-height:\s*min-content/);
  });

  it('lets a page own its scroll when disabled', () => {
    const { container } = render(
      <ThemeProvider theme={theme}>
        <MainContent $scroll={false} />
        <RouteContent $scroll={false} />
      </ThemeProvider>,
    );
    const main = container.querySelector('main') as HTMLElement;
    const route = container.querySelector('main + div') as HTMLElement;
    expect(styleFor(main)).toMatch(/overflow:\s*hidden/);
    expect(styleFor(route)).toMatch(/min-height:\s*0(?:px)?/);
  });
});

describe('PageBody $fill', () => {
  it('does not clip pages that extend into the route padding', () => {
    const { container } = render(
      <ThemeProvider theme={theme}>
        <PageBody $fill />
      </ThemeProvider>,
    );
    const el = container.firstElementChild as HTMLElement;
    expect(styleFor(el)).toMatch(/min-height:\s*0(?:px)?/);
    expect(styleFor(el)).not.toMatch(/overflow:\s*hidden/);
  });
});
