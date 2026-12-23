import { useEffect, useState } from 'react';

/** Current time, refreshed every `every` ms. Countdowns read timestamps from this, never count ticks. */
export function useNow(every = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(id);
  }, [every]);
  return now;
}
