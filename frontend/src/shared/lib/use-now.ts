import { useEffect, useState } from 'react';

/** Current time, refreshed every `every` ms. Countdowns read timestamps from this, never count ticks. */
export function useNow(every = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), every);
    // a background tab's timers are slowed down, so catch up the moment it is seen again
    const wake = () => document.visibilityState === 'visible' && setNow(Date.now());
    document.addEventListener('visibilitychange', wake);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [every]);
  return now;
}
