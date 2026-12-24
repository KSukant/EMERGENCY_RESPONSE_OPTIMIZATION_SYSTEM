import { List, Map as MapIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { usePositions } from '@/shared/api/hooks/use-events';
import type { Position } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { IconButton } from '@/shared/ui/IconButton';
import { createCanvasMap } from './canvas-map';
import type { Camera, CityMap, MapScene } from './city-map';
import { mapText } from './strings';

type Props = {
  /** what the map shows, in words, for screen readers and for when it cannot be drawn */
  label: string;
  facts: string[];
  scene: Partial<MapScene>;
  camera: Camera;
  onTap?: (p: Position) => void;
  onMove?: (centre: Position, done: boolean) => void;
  className?: string;
  /** a picture only: no switch to the text list */
  still?: boolean;
};

const EMPTY: MapScene = { night: false, ambulances: [], route: null, pin: null, hospitals: [], labels: [] };

export function MapView({ label, facts, scene, camera, onTap, onMove, className, still }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const map = useRef<CityMap | null>(null);
  const latest = useRef({ scene, camera });
  const [list, setList] = useState(false);
  const [failed, setFailed] = useState(false);

  const push = () => {
    const fixes = usePositions.getState();
    const { scene: s } = latest.current;
    map.current?.update({
      ...EMPTY,
      ...s,
      ambulances: (s.ambulances ?? []).map((a) => (a.leg || !fixes[a.id] ? a : { ...a, ...fixes[a.id] })),
    });
  };

  useEffect(() => {
    try {
      map.current = createCanvasMap(canvas.current!);
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    const stop = usePositions.subscribe(push);
    return () => {
      stop();
      map.current?.destroy();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    latest.current = { scene, camera };
    map.current?.setCamera(camera);
    map.current?.onTap(onTap ?? null);
    map.current?.onMove(onMove ?? null);
    push();
  });

  const showList = list || failed;
  return (
    <div className={cx(still ? 'bg-wash' : 'relative min-h-0 bg-wash', className)}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={`${label}. ${facts.join('. ')}`}
        className={cx(
          'absolute inset-0 size-full',
          showList && 'invisible',
          onMove ? 'cursor-grab active:cursor-grabbing' : onTap && 'cursor-crosshair',
        )}
      />
      {showList && (
        <div
          className="absolute inset-0 overflow-auto p-4"
          style={{ paddingLeft: (camera.inset?.left ?? 0) + 16, paddingRight: (camera.inset?.right ?? 0) + 64 }}
        >
          {failed && <p className="mb-2 font-semibold">{mapText.failed}</p>}
          <ul className="grid list-none gap-2 p-0">
            {facts.map((f) => (
              <li key={f} className="border-t-[1.5px] border-line pt-2">
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}
      {!failed && !still && (
        <IconButton
          label={list ? mapText.asMap : mapText.asList}
          onClick={() => setList(!list)}
          className="absolute top-3"
          style={{ right: (camera.inset?.right ?? 0) + 12 }}
        >
          {list ? <MapIcon size={20} aria-hidden /> : <List size={20} aria-hidden />}
        </IconButton>
      )}
    </div>
  );
}
