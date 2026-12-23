import { notifyManager, useQueryClient } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';
import { ApiError } from '../client';

/** True while something on screen cannot be refreshed because the server is failing. */
export function useServerTrouble() {
  const cache = useQueryClient().getQueryCache();
  const listen = useCallback(
    (changed: () => void) => cache.subscribe(notifyManager.batchCalls(changed)),
    [cache],
  );
  return useSyncExternalStore(listen, () =>
    cache.getAll().some((q) => {
      const e = q.state.error;
      return q.getObserversCount() > 0 && e instanceof ApiError && (e.status === 0 || e.status >= 500);
    }),
  );
}
