/**
 * @fileoverview Relative-time phrasing for "updated X ago" style labels.
 *
 * Uses `Intl.RelativeTimeFormat` so the wording follows the active locale
 * (for example "5 min. ago" in English and "il y a 5 min" in French). The
 * helper is pure and side-effect free, so every panel that shows a timestamp
 * renders it the same way.
 */

/** Seconds per unit, largest first, used by {@link formatTimeAgo}. */
const TIME_UNITS: ReadonlyArray<readonly [Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
  ['second', 1],
];

/**
 * Formats an elapsed time as a relative phrase such as "5 min. ago" or
 * "3 days ago", using the active locale.
 * @param {number} timestamp - Epoch milliseconds of the event.
 * @param {number} now - Epoch milliseconds of the reference time.
 * @param {string} locale - BCP 47 locale used for the wording.
 * @returns {string} The relative time phrase.
 */
export function formatTimeAgo(timestamp: number, now: number, locale: string): string {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'always', style: 'short' });
  const elapsedSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  for (const [unit, size] of TIME_UNITS) {
    if (elapsedSeconds >= size) {
      return rtf.format(-Math.floor(elapsedSeconds / size), unit);
    }
  }
  // Only a sub-second (or future) elapsed time reaches this point. Keep the
  // value negative so `numeric: 'always'` renders "0 sec. ago" not "in 0 sec.".
  return rtf.format(-elapsedSeconds, 'second');
}
