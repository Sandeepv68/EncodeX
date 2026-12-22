/**
 * Construction options for the desktop notifier.
 *
 * The notifier resolves the current main window lazily so it can be created
 * before the window exists and can tolerate window replacement.
 */
export interface NotifierOptions {
  /** Returns the current main window, or null when no window is available. */
  getMainWindow: () => import('electron').BrowserWindow | null;
}

/**
 * Renderer navigation target associated with a notification click.
 *
 * Used to deep-link the user back to the relevant in-app queue view.
 */
export type NotificationTarget = 'queue' | 'mux';
