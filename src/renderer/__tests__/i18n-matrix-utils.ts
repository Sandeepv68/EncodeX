/**
 * @fileoverview Shared helpers for the Phase 5.1 i18n suites (locale matrix +
 * RTL mirror). Kept OUT of any `*.test.*` file so the helpers are never
 * collected as tests themselves; both suites import them from here.
 *
 * These helpers are deliberately pure/self-contained: they read locale JSON
 * from disk, flatten it to dotted leaf keys, and scan rendered DOM for the two
 * i18n failure signatures (unsatisfied interpolation tokens and leaked
 * translation keys).
 */

import { readFileSync } from 'fs';
import path from 'path';

/** Directory holding the 56 locale JSON resources. */
export const LOCALES_DIR = path.resolve(process.cwd(), 'src/renderer/i18n/locales');

/** The reference locale; every other file must match its keys. */
export const BASE_LOCALE = 'en-US';

/**
 * Locale values that are deliberately identical to the English source, keyed
 * by dotted key. Each entry lists the locales where the English string is the
 * intended translation: product names (`EncodeX`, `OpenAI`, `Remux`),
 * acronyms (`CRF`, `MCP`, `AI`), and true cognates (`Video` in German,
 * `Contact` in French, `Video` in Spanish Mexico).
 *
 * The file lives next to the locale tables (`scripts/locale-data`) and is the
 * reviewed baseline for the "no English placeholder" guard: a locale may only
 * keep the English string when the baseline records it.
 */
export const INTENTIONALLY_IDENTICAL: Record<string, string[]> = JSON.parse(
  readFileSync(path.resolve(process.cwd(), 'scripts/locale-data/intentional-identical.json'), 'utf8'),
) as Record<string, string[]>;

export interface FlatEntry {
  key: string;
  value: string;
}

/** Flattens a parsed locale JSON into its leaf entries (dot-delimited keys). */
export function flattenEntries(json: Record<string, unknown>, prefix = '', out: FlatEntry[] = []): FlatEntry[] {
  for (const [key, child] of Object.entries(json)) {
    const joined = prefix ? `${prefix}.${key}` : key;
    if (child !== null && typeof child === 'object' && !Array.isArray(child)) {
      flattenEntries(child as Record<string, unknown>, joined, out);
    } else {
      out.push({ key: joined, value: String(child) });
    }
  }
  return out;
}

export function loadLocale(fileName: string): { entries: FlatEntry[]; keys: Set<string>; raw: Record<string, unknown> } {
  const raw = JSON.parse(readFileSync(path.join(LOCALES_DIR, fileName), 'utf8')) as Record<string, unknown>;
  const entries = flattenEntries(raw);
  return { entries, keys: new Set(entries.map((e) => e.key)), raw };
}

export const baseLocale = loadLocale(`${BASE_LOCALE}.json`);

/**
 * Every translation key the app can render, derived from the reference
 * locale. Key parity is asserted separately by the integrity test, so this set
 * is authoritative for the whole corpus once that test has run.
 */
export const TRANSLATION_KEYS = baseLocale.keys;

/** Matches any `{{token}}` surrogate that survived interpolation. */
export const RAW_TOKEN_PATTERN = /\{\{[^}]*\}\}/;

/** Every dotted leaf key, escaped and joined into one matcher. */
export const LEAKED_KEY_PATTERN = new RegExp(
  `(?:${[...TRANSLATION_KEYS]
    .filter((key) => key.includes('.'))
    .map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|')})`,
);

/**
 * Walks the visible text nodes of a rendered page and returns every one that
 * is (or embeds) a raw translation key -- the signature of a `t()` fallback
 * leaking the key itself to the user.
 */
export function rawKeysInBody(root: HTMLElement): string[] {
  const leaked: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode()) !== null) {
    const text = (node as Text).data;
    if (text.trim() === '') continue;
    if (TRANSLATION_KEYS.has(text.trim())) leaked.push(`exact key "${text.trim()}"`);
    const embedded = text.match(LEAKED_KEY_PATTERN);
    if (embedded) leaked.push(`key "${embedded[0]}" embedded in "${text.slice(0, 80)}"`);
  }
  return leaked;
}

/** A single passable integrity rule, per value. */
function interpolationTokens(value: string): string[] {
  const tokens: string[] = [];
  const re = /\{\{([^}]*)\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(value)) !== null) {
    if (match[1].trim() === '') return ['<empty token>'];
    tokens.push(match[1].trim());
  }
  return tokens;
}

/**
 * Product names, protocol terms, and file-type words that legitimately render
 * as the English string in every locale, so they are exempt from the
 * "must be translated" check. Mirrors the `allowIdentical` set in
 * `scripts/locale-backfill.mjs`.
 */
const ALWAYS_IDENTICAL = new Set([
  'copilot.op.remux',
  'copilot.op.demux',
  'settings.ai.providers.openai',
  'settings.ai.providers.anthropic',
  'settings.ai.providers.gemini',
  'settings.ai.baseUrlPlaceholder',
  // CRF is the FFmpeg quality-mode acronym; only the numeric value changes.
  'copilot.target.crf',
  // The mux queue's job-kind chips name the two operations; every locale
  // keeps the product terms.
  'muxQueue.kindRemux',
  'muxQueue.kindDemux',
  'history.familyLabels.demux',
  'history.familyLabels.mcp',
  'history.familyLabels.remux',
  'history.sourceLabels.gui',
  'history.sourceLabels.mcp',
]);

/**
 * Keys that are identical to the English source only in specific locales
 * because the target language happens to use the same word (true cognates such
 * as Danish "Send"/"Plan" or Dutch "Model"). Being cognates, they are not
 * English placeholders and must not be flagged.
 */
const COGNATE_IDENTICAL: Record<string, Set<string>> = {
  'settings.ai.model': new Set(['af-ZA', 'da-DK', 'id-ID', 'ms-MY', 'ms-SG', 'nl-BE', 'nl-NL', 'pl-PL']),
  'copilot.advanced': new Set(['fil-PH', 'kl-GL', 'tl-PH']),
  'copilot.plan': new Set(['da-DK']),
  // The target-summary labels use the standard loanwords of each language.
  'copilot.target.video': new Set([
    'af-ZA',
    'da-DK',
    'de-BE',
    'de-DE',
    'es-MX',
    'fi-FI',
    'id-ID',
    'it-IT',
    'kl-GL',
    'ms-MY',
    'ms-SG',
    'nb-NO',
    'nl-BE',
    'nl-NL',
    'sv-SE',
    'vi-VN',
  ]),
  'copilot.target.audio': new Set([
    'de-BE',
    'de-DE',
    'es-AR',
    'es-CL',
    'es-ES',
    'es-MX',
    'fr-BE',
    'fr-CA',
    'fr-FR',
    'id-ID',
    'it-IT',
    'ms-MY',
    'ms-SG',
    'nl-BE',
    'nl-NL',
    'pl-PL',
  ]),
  'copilot.target.container': new Set(['da-DK', 'de-BE', 'de-DE', 'nb-NO', 'nl-BE', 'nl-NL', 'sv-SE']),
  // The mux queue reuses each locale's own batch-queue wording, so a handful of
  // its keys are true cognates of the English source.
  'muxQueue.start': new Set(['da-DK', 'nb-NO']),
  'muxQueue.pause': new Set(['fr-BE', 'fr-CA', 'fr-FR', 'nb-NO']),
  'muxQueue.detailsTargets': new Set(['da-DK', 'fil-PH', 'it-IT', 'ms-MY', 'ms-SG', 'tl-PH']),
  'history.status': new Set(['af-ZA', 'da-DK', 'de-BE', 'de-DE', 'id-ID', 'ms-MY', 'ms-SG', 'nb-NO', 'nl-BE', 'nl-NL', 'sv-SE']),
  'history.metadata': new Set(['af-ZA', 'da-DK', 'fil-PH', 'id-ID', 'ms-MY', 'ms-SG', 'nb-NO', 'sv-SE', 'tl-PH']),
  'history.details': new Set(['nl-BE', 'nl-NL']),
  'history.error': new Set(['es-AR', 'es-CL', 'es-ES', 'es-MX', 'fil-PH', 'tl-PH']),
  'history.source': new Set(['fr-BE', 'fr-CA', 'fr-FR']),
  'history.input': new Set(['ms-MY', 'ms-SG', 'sv-SE', 'tl-PH']),
  'history.familyLabels.batch': new Set(['fil-PH', 'tl-PH']),
  'history.familyLabels.workflow': new Set(['tl-PH']),
  'history.sourceLabels.workflow': new Set(['tl-PH']),
};

/**
 * The keys that must carry a real, non-English translation in every
 * non-English locale (plan stage 3d). Key *existence* is already guaranteed by
 * parity in `assertLocaleIntegrity`; this set drives the stricter "was actually
 * translated" check. Product names and true cognates are exempted via
 * `ALWAYS_IDENTICAL` / `COGNATE_IDENTICAL`.
 *
 * `gettingStarted.*` joined the set when the Dashboard card gained the MCP and
 * AI-provider setup actions: `sync:locales` copies the English string into
 * every locale, so without this guard a new Getting Started key would silently
 * ship as an English placeholder in all 47 non-English locales.
 *
 * `muxQueue.*` joined the set for the same reason, when the remux/demux queue
 * shipped: its keys are the ones an English placeholder is most likely to slip
 * through, since they are added to every locale at once.
 */
export const NON_ENGLISH_REQUIRED = new Set(
  [...baseLocale.keys].filter(
    (key) =>
      key.startsWith('copilot.') ||
      key.startsWith('settings.ai.') ||
      key.startsWith('gettingStarted.') ||
      key.startsWith('muxQueue.') ||
      key.startsWith('history.'),
  ),
);

/** English source values, keyed by dotted key, for identity comparison. */
const enValues = new Map(baseLocale.entries.map((e) => [e.key, e.value]));

/**
 * Returns the `copilot.*` / `settings.ai.*` / `gettingStarted.*` keys whose
 * value is still byte-identical to the English source in `entries`, excluding
 * product terms and true cognates. Empty means every required key carries a
 * real translation.
 */
export function untranslatedRequiredKeys(localeCode: string, entries: FlatEntry[]): string[] {
  const problems: string[] = [];
  for (const { key, value } of entries) {
    if (!NON_ENGLISH_REQUIRED.has(key)) continue;
    if (ALWAYS_IDENTICAL.has(key)) continue;
    if (COGNATE_IDENTICAL[key]?.has(localeCode)) continue;
    if (value === enValues.get(key)) problems.push(key);
  }
  return problems.sort();
}

/**
 * Verifies a locale file against the reference: key parity, no empty values,
 * no value that is just its own key, and well-formed interpolation tokens.
 * Returns a list of problems (empty = healthy).
 */
export function assertLocaleIntegrity(fileName: string, entries: FlatEntry[], keys: Set<string>): string[] {
  const problems: string[] = [];
  for (const key of baseLocale.keys) {
    if (!keys.has(key)) problems.push(`missing key "${key}"`);
  }
  for (const key of keys) {
    if (!baseLocale.keys.has(key)) problems.push(`extra key "${key}"`);
  }
  for (const { key, value } of entries) {
    if (value === '') problems.push(`empty value for "${key}"`);
    if (value === key) problems.push(`value equals its own key "${key}"`);
    for (const token of interpolationTokens(value)) {
      if (token === '<empty token>') problems.push(`empty interpolation token in "${key}"`);
    }
    const opens = (value.match(/\{\{/g) ?? []).length;
    const closes = (value.match(/\}\}/g) ?? []).length;
    if (opens !== closes) problems.push(`unbalanced interpolation in "${key}": ${value.slice(0, 80)}`);
  }
  return problems;
}
