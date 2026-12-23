import { useEffect } from 'react';

/** The control room works in the night theme. */
export function useNight() {
  useEffect(() => {
    document.documentElement.classList.add('night');
    return () => document.documentElement.classList.remove('night');
  }, []);
}
