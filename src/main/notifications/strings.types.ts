/**
 * Interpolation variables used when rendering localized notification strings.
 *
 * Keys correspond to `{{placeholder}}` tokens in notification copy; values are
 * stringified when inserted and may be omitted when not applicable.
 */
export type NotificationStringVars = Record<string, string | number | undefined>;
