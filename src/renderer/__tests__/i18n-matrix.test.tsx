/**
 * @fileoverview Phase 5.1 locale matrix (finding F7): every routed page in
 * every shipped locale.
 *
 * The rest of the renderer suite runs against the mocked `react-i18next` in
 * `test-setup.ts`, which hardcodes a few dozen English strings. That mock
 * cannot tell you whether `de-DE` ships a value whose interpolation token is
 * never satisfied, or whether `ja-JP` renders a raw translation key because a
 * component calls `t('typo.ed.key')`. This suite unmocks `react-i18next` and
 * renders the real fifteen pages against the real i18next instance loaded with
 * all 56 locale files, asserting the three things the plan demands:
 *
 *  (a) no page error -- the crash tripwire makes any `window.error`,
 *      unhandled rejection, or raw `console.error` during a render fatal in
 *      every strictness mode, so "did not throw / did not console-error" is
 *      enforced here rather than re-implemented;
 *  (b) no raw `{{token}}` monument survives into visible text (a value was
 *      found but its interpolation value was missing);
 *  (c) no raw translation key renders as visible text (the `t()` fallback
 *      returns the key itself when it is missing).
 *
 * The suite additionally re-runs the key-parity + value-integrity checks that
 * `scripts/validate-locales.mjs` performs, so a broken locale JSON fails the
 * test tier without a separate job (the plan's "test-time variant").
 *
 * The suite runs as its own CI gate (`test:locale-matrix`), because 56 x 15
 * mounts in real-i18next mode is too slow for the shared unit tier.
 *
 * Shared helpers live in `./i18n-matrix-utils` (never collected as tests);
 * the sibling `rtl-direction.test.tsx` exercises the RTL half of F7.
 *
 * @see e2e/specs/.. for the sibling RTL/keyboard suites
 * @see scripts/validate-locales.mjs (the CLI analogue of the integrity test)
 */

import { describe, it, expect, afterAll, beforeAll, vi } from 'vitest';
import { I18nextProvider } from 'react-i18next';
import type { ReactNode } from 'react';
import { readdirSync } from 'fs';
import { act } from '@testing-library/react';
import { PAGE_ROUTES, renderPage, stubScrollIntoView } from '../../test-utils/page-render';
import { expectAppLog } from '../../test-utils/crash-tripwire';
import { LOCALES, isRtlLocale } from '../i18n/localeMeta';
import { useLanguageDirection } from '../useLanguageDirection';
import {
  assertLocaleIntegrity,
  baseLocale,
  INTENTIONALLY_IDENTICAL,
  loadLocale,
  LOCALES_DIR,
  BASE_LOCALE,
  NON_ENGLISH_REQUIRED,
  RAW_TOKEN_PATTERN,
  rawKeysInBody,
  untranslatedRequiredKeys,
} from './i18n-matrix-utils';

// The global suite mocks `react-i18next` for speed. This suite needs the real
// hooks so pages translate against the real 56-locale resource set. Vitest
// hoists `vi.unmock` above every static import in this file, so the pages and
// the i18n config below all link against the real module.
vi.unmock('react-i18next');

import i18n from '../i18n/config';

/**
 * Mirrors the production direction wiring (AppLayout in the real app runs
 * `useLanguageDirection` once), so `document.dir` reflects the active locale
 * and RTL assertions have something to read.
 */
function DirectionApplier({ children }: { children: ReactNode }): ReactNode {
  useLanguageDirection();
  return children;
}

const wrapTranslation = (children: ReactNode): ReactNode => (
  <I18nextProvider i18n={i18n}>
    <DirectionApplier>{children}</DirectionApplier>
  </I18nextProvider>
);

describe('5.1 locale matrix', () => {
  let restoreScrollIntoView: (() => void) | undefined;

  beforeAll(() => {
    restoreScrollIntoView = stubScrollIntoView();
  });

  afterAll(() => {
    restoreScrollIntoView?.();
  });

  it('every locale file matches the reference key set with intact values', () => {
    const localeCodes = LOCALES.map((meta) => meta.code);
    const fileNames = readdirSync(LOCALES_DIR)
      .filter((name) => name.endsWith('.json'))
      .sort();
    expect(localeCodes.length).toBe(fileNames.length);
    expect(localeCodes.sort()).toEqual(fileNames.map((name) => name.replace(/\.json$/, '')));

    for (const fileName of fileNames) {
      if (fileName === `${BASE_LOCALE}.json`) continue;
      const locale = loadLocale(fileName);
      const problems = assertLocaleIntegrity(fileName, locale.entries, locale.keys);
      expect(problems, `${fileName}: locale file failed integrity checks:\n - ${problems.sort().slice(0, 40).join('\n - ')}`).toHaveLength(
        0,
      );
    }
  });

  it('ships a real translation for every copilot.*, settings.ai.*, gettingStarted.* and muxQueue.* key', () => {
    // Stage 3d guard: the Copilot UI, the AI provider settings copy, the
    // Getting Started card and the remux/demux mux queue must not fall back to
    // English placeholders in any shipped locale. Product names (Copilot,
    // OpenAI, Anthropic, Google Gemini, Remux, Demux), the API base-URL
    // placeholder, and true cognates are exempted in the helper; everything
    // else must differ from the en-US string. The target set is non-trivial,
    // else the check is vacuous.
    expect(NON_ENGLISH_REQUIRED.size).toBeGreaterThan(80);

    // The Getting Started block is in scope, so a new key there cannot ship
    // as an English placeholder without this test failing.
    expect(NON_ENGLISH_REQUIRED.has('gettingStarted.enableMcp')).toBe(true);
    expect(NON_ENGLISH_REQUIRED.has('gettingStarted.mcpEnabled')).toBe(true);
    expect(NON_ENGLISH_REQUIRED.has('gettingStarted.connectAiProviders')).toBe(true);

    // English variants (en-AU, en-GB, ...) legitimately share the source
    // strings, so the "must be translated" rule only applies to non-English
    // locales.
    const fileNames = readdirSync(LOCALES_DIR)
      .filter((name) => name.endsWith('.json') && !name.startsWith('en-'))
      .sort();
    expect(fileNames.length).toBeGreaterThan(40);

    for (const fileName of fileNames) {
      const localeCode = fileName.replace(/\.json$/, '');
      const locale = loadLocale(fileName);
      const untranslated = untranslatedRequiredKeys(localeCode, locale.entries);
      expect(
        untranslated,
        `${localeCode}: these keys are still byte-identical to en-US, so the ${localeCode} file ships English placeholders:\n - ${untranslated.join('\n - ')}`,
      ).toHaveLength(0);
    }
  });

  it('knows every route by heart (harness guard so the loop cannot empty out)', () => {
    expect(PAGE_ROUTES).toHaveLength(15);
    expect(new Set(PAGE_ROUTES.map((r) => r.name)).size).toBe(15);
  });

  it('ships no untranslated English outside the recorded cognates and product names', () => {
    // Every non-English locale must translate every string, with one
    // documented exception: the strings that are genuinely the same word in
    // that language, or a product name / acronym. Those are listed in
    // `scripts/locale-data/intentional-identical.json`. A new English
    // placeholder slipping into a locale fails here instead of shipping.
    const enValues = new Map(baseLocale.entries.map((e) => [e.key, e.value]));
    const problems: string[] = [];

    for (const { code } of LOCALES) {
      if (code.startsWith('en-')) continue;
      const locale = loadLocale(`${code}.json`);
      for (const { key, value } of locale.entries) {
        if (value !== enValues.get(key)) continue;
        if (INTENTIONALLY_IDENTICAL[key]?.includes(code)) continue;
        problems.push(`${code}: ${key} = ${JSON.stringify(value)}`);
      }
    }

    expect(
      problems,
      `these strings ship the English source in a non-English locale without being recorded as an intentional cognate or product name:\n - ${problems
        .slice(0, 40)
        .join('\n - ')}`,
    ).toHaveLength(0);
  });

  it('reads real, non-English resources for a sample of locales', async () => {
    // Anchor for the whole matrix: if the real resource set ever stops
    // loading, every `t()` silently falls back to returning its key and the
    // leaked-key checks in the loop below would catch it - but a direct
    // assertion makes the mechanism explicit and fails on the first drifted
    // locale rather than a wall of renders. For each sampled locale, find a
    // key whose value differs from the English one and assert `t` returns it.
    const samples = ['fr-FR', 'de-DE', 'ar-AE', 'ja-JP', 'ru-RU', 'hi-IN'];

    for (const code of samples) {
      const locale = loadLocale(`${code}.json`);
      await i18n.changeLanguage(code);
      expect(i18n.language).toBe(code);

      const enValues = new Map(baseLocale.entries.map((e) => [e.key, e.value]));
      const different = locale.entries.find(
        (e) => enValues.get(e.key) !== undefined && enValues.get(e.key) !== e.value && e.value !== e.key,
      );
      expect(different, `${code} shares every value with en-US; pick a locale that actually differs to anchor the matrix`).toBeDefined();
      expect(i18n.t(different!.key)).toBe(different!.value);
    }
  });

  for (const { code } of LOCALES) {
    it(`renders all 15 routes in ${code} without errors, raw tokens, or leaked keys`, async () => {
      // Rendering pages in a benign default state legitimately produces app
      // WARNs (empty queue, no selection, ...). The matrix's job is i18n
      // integrity, not warning hygiene, so the app's own warnings are
      // declared; any window error, unhandled rejection, or raw console.error
      // stays fatal and fails the test ("no pageerror").
      expectAppLog('warn', /\[WARN\] \[[^\]]*\]/);

      await i18n.changeLanguage(code);
      expect(i18n.language).toBe(code);

      for (const route of PAGE_ROUTES) {
        let pageError: unknown = null;
        let result: { unmount: () => void } | null = null;
        try {
          result = renderPage(route.name, { wrap: wrapTranslation });
        } catch (err) {
          pageError = err;
        }
        expect(pageError, `${code} / ${route.name} threw while rendering`).toBeNull();

        // Let mount effects (async store loads, direction effect) settle before
        // reading the DOM.
        await act(async () => {
          await Promise.resolve();
        });

        const expectedDir = isRtlLocale(code) ? 'rtl' : 'ltr';
        expect(document.dir, `${code} / ${route.name} must set dir to the locale's direction`).toBe(expectedDir);

        const body = document.body;
        const bodyText = body.textContent ?? '';

        expect(RAW_TOKEN_PATTERN.test(bodyText), `${code} / ${route.name} rendered an unsatisfied interpolation token`).toBe(false);

        const leaked = rawKeysInBody(body);
        expect(leaked, `${code} / ${route.name} rendered raw translation keys`).toHaveLength(0);

        result?.unmount();
      }
    });
  }
});
