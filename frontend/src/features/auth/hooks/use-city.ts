import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Role } from '@/shared/api/contract';
import type { CityScene } from '@/shared/scene/types';
import { auth } from '../strings';

/** Loads the 3D city after the page is usable, and frees it on leaving. */
export function useCity(
  stage: RefObject<HTMLElement | null>,
  panel: RefObject<HTMLElement | null>,
  role: Role | null,
) {
  const scene = useRef<CityScene | null>(null);
  const wanted = useRef(role);
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [failed, setFailed] = useState(false);
  const playingNow = useRef(playing);

  useEffect(() => {
    let left = false;
    // Asked first, so a browser without 3D shows the picture without errors or a wasted download.
    if (!document.createElement('canvas').getContext('webgl2')) {
      queueMicrotask(() => setFailed(true));
      return;
    }
    import('@/shared/scene/city-scene')
      .then(({ createCityScene }) => {
        if (left || !stage.current || !panel.current) return;
        scene.current = createCityScene({
          stage: stage.current,
          panel: panel.current,
          words: auth.scene,
          playing: playingNow.current,
        });
        scene.current.look(wanted.current);
      })
      .catch(() => {
        if (!left) setFailed(true);
      });
    return () => {
      left = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [stage, panel]);

  useEffect(() => {
    wanted.current = role;
    scene.current?.look(role);
  }, [role]);

  const toggle = () => {
    playingNow.current = !playing;
    scene.current?.play(!playing);
    setPlaying(!playing);
  };

  return { playing, failed, toggle };
}
