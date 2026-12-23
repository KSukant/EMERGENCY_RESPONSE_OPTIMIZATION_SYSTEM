import { useEffect, useState } from 'react';
import { sendPosition } from '@/shared/api/hooks/use-driver';
import { DEMO_MODE } from '@/shared/lib/api-mode';
import { inArea } from '@/shared/lib/city-plan';

export type GpsNote = 'blocked' | 'outside' | null;
const KEY = 'eros.driver.realGps';

/** Where positions come from while on duty, and whether the screen can be kept awake. */
export type Presence = ReturnType<typeof usePresence>;

export function usePresence(onDuty: boolean) {
  const [realGps, setRealGps] = useState(() => !DEMO_MODE || sessionStorage.getItem(KEY) === '1');
  const [gpsNote, setGpsNote] = useState<GpsNote>(null);
  const [awake, setAwake] = useState(() => 'wakeLock' in navigator);

  useEffect(() => {
    if (!onDuty) return;
    sessionStorage.setItem(KEY, realGps ? '1' : '0');
    if (!realGps || !navigator.geolocation) {
      void sendPosition({ source: 'sim' }).catch(() => {});
      return;
    }
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const position = { lat: coords.latitude, lng: coords.longitude };
        setGpsNote(inArea(position) ? null : 'outside');
        void sendPosition({ source: 'gps', position, heading: coords.heading ?? undefined }).catch(() => {});
      },
      () => {
        setGpsNote('blocked');
        setRealGps(false);
      },
      { enableHighAccuracy: true },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [onDuty, realGps]);

  useEffect(() => {
    if (!onDuty || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let left = false;
    const take = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        setAwake(true);
        if (left) void lock.release();
      } catch {
        setAwake(false);
      }
    };
    void take();
    document.addEventListener('visibilitychange', take);
    return () => {
      left = true;
      document.removeEventListener('visibilitychange', take);
      void lock?.release();
    };
  }, [onDuty]);

  return { realGps, setRealGps, gpsNote, awake };
}
