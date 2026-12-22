import { Notification, BrowserWindow } from 'electron';
import { IPC } from '../../shared/ipc-channels';
import type { NotificationTarget, NotifierOptions } from './types';

/**
 * Sends OS desktop notifications for EncodeX events when enabled and appropriate.
 *
 * Notifications are suppressed when unsupported, disabled, or when the main window is focused.
 * Recent notifications can be deduped by key, and clicks refocus the app and optionally route
 * the renderer to a target view.
 */
export class DesktopNotifier {
  private opts: NotifierOptions;
  private enabled = false;
  private recent = new Map<string, number>();
  private ttlMs = 8000;

  constructor(opts: NotifierOptions) {
    this.opts = opts;
  }

  isSupported(): boolean {
    try {
      return Notification.isSupported();
    } catch {
      return false;
    }
  }

  setEnabled(v: boolean): void {
    this.enabled = Boolean(v);
  }

  getEnabled(): boolean {
    return this.enabled;
  }

  shouldNotify(win: BrowserWindow | null): boolean {
    if (!win) return false;
    try {
      return !win.isFocused() || win.isMinimized();
    } catch {
      return true;
    }
  }

  notify(title: string, body: string, dedupeKey?: string, opts?: { target?: NotificationTarget }): void {
    try {
      if (!this.enabled) return;
      if (!this.isSupported()) return;
      const win = this.opts.getMainWindow();
      if (!this.shouldNotify(win)) return;
      if (dedupeKey) {
        const now = Date.now();
        const last = this.recent.get(dedupeKey);
        if (last && now - last < this.ttlMs) return;
        this.recent.set(dedupeKey, now);
      }
      const n = new Notification({ title, body });
      n.on('click', () => {
        try {
          if (win) {
            if (win.isMinimized()) win.restore();
            win.show();
            win.focus();
            if (opts?.target && !win.isDestroyed()) {
              win.webContents.send(IPC.NOTIFICATIONS_CLICKED, { target: opts.target });
            }
          }
        } catch {
          /* ignore */
        }
      });
      n.show();
    } catch {
      /* never throw */
    }
  }
}

let instance: DesktopNotifier | null = null;
/**
 * Creates and stores the singleton desktop notifier used by the main process.
 * @param {NotifierOptions} opts - Dependencies required by the notifier.
 * @returns {DesktopNotifier} The initialized notifier instance.
 */
export function initNotifier(opts: NotifierOptions): DesktopNotifier {
  instance = new DesktopNotifier(opts);
  return instance;
}
/**
 * Returns the previously initialized desktop notifier, if any.
 * @returns {DesktopNotifier | null} The singleton notifier, or null before initialization.
 */
export function getNotifier(): DesktopNotifier | null {
  return instance;
}
