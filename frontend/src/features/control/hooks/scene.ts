import type { Camera, MapScene } from '@/shared/map/city-map';
import type { CaseDetail, Position } from '@/shared/api/contract';
import type { Compare, ControlBoard } from '@/shared/api/contract-desk';
import { caseMap, prepShare } from '@/shared/lib/case-view';
import type { Way } from '../components/ComparePanel';
import { control as t } from '../strings';

const freeBeds = (h: ControlBoard['hospitals'][number]) =>
  Object.values(h.beds).reduce((n, w) => n + w.free, 0);

const WAITING = ['new', 'finding_ambulance', 'offered', 'to_patient'];

/** The whole city, the selected case, or the two ways of matching. */
export function controlScene(
  board: ControlBoard,
  selected: CaseDetail | undefined,
  compare: { data: Compare; way: Way } | null,
): { scene: Partial<MapScene>; camera: Camera } {
  if (compare) {
    const { data, way } = compare;
    const spot = new Map([...data.ambulances, ...data.patients].map((s) => [s.id, s.position]));
    return {
      scene: {
        night: true,
        ambulances: data.ambulances.map((a) => ({ ...a, heading: 90 })),
        pins: data.patients.map((p) => p.position),
        lines: data[way]
          .filter((p) => p.ambulanceId)
          .map((p) => ({
            from: spot.get(p.ambulanceId!)!,
            to: spot.get(p.patientId)!,
            text: t.compare.min(p.minutes!),
            tone: p.minutes! > 10 ? 'need' : 'move',
          })),
      },
      camera: { fit: [...spot.values()], zoom: 14, anchorY: 0.5 },
    };
  }
  const hospitals = board.hospitals.map((h) => ({
    id: h.id,
    position: h.position,
    name: h.name,
    fill: Math.min(1, freeBeds(h) / 20),
  }));
  const labels = board.hospitals
    .filter((h) => freeBeds(h) > 0)
    .map((h) => ({ position: h.position, text: t.bedTag(freeBeds(h)), tone: 'busy' as const }));
  const ambulances = board.ambulances
    .filter((a) => a.onDuty)
    .map((a) => ({ id: a.id, label: a.number, position: a.position, heading: a.heading }));
  const pins: Position[] = board.cases.filter((c) => WAITING.includes(c.state)).map((c) => c.position);
  const overview: Camera = {
    fit: [...board.hospitals.map((h) => h.position), ...ambulances.map((a) => a.position)],
    zoom: 14,
    compact: true,
  };
  if (!selected) {
    return { scene: { night: true, ambulances, pins, hospitals, labels }, camera: overview };
  }
  const one = caseMap(selected);
  const van = one.scene.ambulances?.[0];
  const target = selected.hospital;
  // only the chosen ambulance and hospital are named, so labels never sit on each other
  const names = [
    ...(target ? [{ position: target.position, text: target.name, tone: 'ready' as const }] : []),
    ...(van ? [{ position: van.position, text: t.ambulanceName(van.label), tone: 'ink' as const }] : []),
  ];
  const all = [selected.position, van?.position, target?.position].filter((p): p is Position => !!p);
  return {
    scene: {
      night: true,
      ambulances: [...ambulances.filter((a) => a.id !== van?.id), ...(one.scene.ambulances ?? [])],
      route: one.scene.route,
      pins,
      hospitals: hospitals.map((h) =>
        h.id === selected.hospital?.id ? { ...h, fill: prepShare(selected.prep) } : h,
      ),
      labels: names,
    },
    camera: { fit: all, zoom: 14, compact: true, pad: { top: 72, bottom: 48 } },
  };
}
