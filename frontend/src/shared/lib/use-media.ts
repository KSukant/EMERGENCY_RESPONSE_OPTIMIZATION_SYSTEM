import { useCallback, useSyncExternalStore } from 'react';

/** True while the window matches, and follows it when it changes. */
export function useMedia(query: string) {
  const listen = useCallback(
    (changed: () => void) => {
      const media = matchMedia(query);
      media.addEventListener('change', changed);
      return () => media.removeEventListener('change', changed);
    },
    [query],
  );
  return useSyncExternalStore(listen, () => matchMedia(query).matches);
}
