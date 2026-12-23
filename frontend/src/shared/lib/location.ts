import { useCallback, useEffect, useState } from 'react';
import type { Position } from '@/shared/api/contract';
import { inArea } from './city-plan';

export type LocationStatus = 'asking' | 'ok' | 'blocked' | 'weak' | 'outside';
const WEAK_METRES = 200;

/** The demo tool "Location blocked" exists in development only. */
const blockedByTool = () => import.meta.env.DEV && localStorage.getItem('eros.dev.noLocation') === '1';

/** Asks once for the phone's location. A doubtful answer is reported, never replaced by a default. */
export function useMyLocation(onFound: (p: Position) => void) {
  const [status, setStatus] = useState<LocationStatus>(() =>
    !navigator.geolocation || blockedByTool() ? 'blocked' : 'asking',
  );
  const [attempt, setAttempt] = useState(0);
  const [found] = useState(() => ({ run: onFound }));

  useEffect(() => {
    if (!navigator.geolocation || blockedByTool()) return;
    let left = false;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (left) return;
        const position = { lat: coords.latitude, lng: coords.longitude };
        if (!inArea(position)) return setStatus('outside');
        setStatus(coords.accuracy > WEAK_METRES ? 'weak' : 'ok');
        found.run(position);
      },
      () => !left && setStatus('blocked'),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 15_000 },
    );
    return () => {
      left = true;
    };
  }, [attempt, found]);

  const retry = useCallback(() => {
    if (!navigator.geolocation || blockedByTool()) return setStatus('blocked');
    setStatus('asking');
    setAttempt((n) => n + 1);
  }, []);

  return { status, retry };
}
