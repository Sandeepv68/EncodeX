/**
 * @fileoverview Hook reporting the availability of the transcoder backends.
 *
 * The main process resolves, for every backend, whether the executables it
 * needs are present and where they were found (bundled with the app, on the
 * system PATH, or missing). This hook loads that report once on mount and
 * exposes a `refresh()` so the Settings UI can re-check after the user
 * installs a backend.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { bridgePromise } from '../utils/bridge-call';
import type { TranscoderBackendStatus } from '../../shared/types';
import type { TranscoderBackendsState } from './types';

/**
 * React hook exposing the transcoder backend availability report.
 *
 * The probe runs when the section becomes active and can be re-run with
 * `refresh()`; results from a superseded probe are discarded so a slow first
 * response cannot overwrite a newer one.
 *
 * The hook deliberately keeps its state untouched when the probe returns
 * nothing: an empty report carries no information, and writing it back would
 * re-render the section for no reason. The UI reads that state as "still
 * checking".
 *
 * @param {boolean} active - True while the section is on the visible tab. The
 *   probe is skipped while it is false, so the app does not shell out to the
 *   PATH lookup on every start.
 * @returns {TranscoderBackendsState} The per-backend statuses plus a failure
 *   flag and a `refresh()` callback.
 */
export function useTranscoderBackends(active: boolean): TranscoderBackendsState {
  const [statuses, setStatuses] = useState<TranscoderBackendStatus[]>([]);
  const [failed, setFailed] = useState(false);
  const requestId = useRef(0);

  const load = useCallback(() => {
    const id = requestId.current + 1;
    requestId.current = id;
    bridgePromise(() => window.electronAPI?.getTranscoderStatus?.() ?? Promise.resolve([]))
      .then((result) => {
        if (requestId.current !== id) return;
        const next = result ?? [];
        if (next.length === 0) return;
        setStatuses(next);
        setFailed(false);
      })
      .catch(() => {
        if (requestId.current !== id) return;
        setFailed(true);
      });
  }, []);

  useEffect(() => {
    if (!active) return;
    load();
  }, [active, load]);

  const refresh = useCallback(() => {
    load();
  }, [load]);

  return { statuses, failed, refresh };
}
