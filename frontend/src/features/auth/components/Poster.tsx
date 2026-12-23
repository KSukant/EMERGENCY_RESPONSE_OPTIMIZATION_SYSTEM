import { toPosition } from '@/shared/lib/city-plan';
import { MapView } from '@/shared/map/MapView';
import { auth } from '../strings';

/** The still picture used when 3D cannot start: the same city from above. */
export default function Poster() {
  return (
    <MapView
      className="login-poster"
      still
      label={auth.sceneLabel}
      facts={[auth.city]}
      camera={{
        fit: [
          [-20, 0.4],
          [25.2, -27.6],
          [-4.9, 2],
        ].map((p) => toPosition(p as [number, number])),
      }}
      scene={{
        pin: toPosition([-4.9, -6.4]),
        hospitals: [{ id: 'h1', position: toPosition([25.2, -27.6]), fill: 1 }],
        ambulances: [{ id: 'poster', label: '07', position: toPosition([-20, 0.4]), heading: 90 }],
      }}
    />
  );
}
