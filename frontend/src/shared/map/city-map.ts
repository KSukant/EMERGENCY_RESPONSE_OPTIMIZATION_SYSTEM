/**
 * The only map surface screens know. Today it is a canvas drawing of the model city;
 * Google Maps can replace the inside later without any screen changing.
 */
import type { Leg, Position } from '@/shared/api/contract';

export type MapAmbulance = {
  id: string;
  /** painted on the roof */
  label: string;
  position: Position;
  heading: number;
  /** when given, the ambulance is driven smoothly along this road */
  leg?: Leg | null;
};

export type MapScene = {
  night: boolean;
  ambulances: MapAmbulance[];
  /** the road being driven; only the part still ahead is drawn */
  route: Leg | null;
  pin: Position | null;
  /** whole roads, drawn solid: a case that is over */
  roads?: Position[][];
  /** the name is written beside the building where there is room */
  hospitals: { id: string; position: Position; fill: number; name?: string }[];
  /** more people waiting, besides `pin` */
  pins?: Position[];
  /** who would go to whom, drawn as arcs */
  lines?: { from: Position; to: Position; text: string; tone: 'move' | 'need' }[];
  labels: { position: Position; text: string; tone: 'ready' | 'busy' | 'ink' }[];
};

export type Camera = {
  /** keep all of these in view */
  fit?: Position[];
  center?: Position;
  /** pixels per plan unit */
  zoom?: number;
  /** radians */
  rotation?: number;
  /** ambulance id to stay with */
  follow?: string;
  /** turn the map so the followed ambulance drives up the screen */
  headingUp?: boolean;
  /** pixels covered by panels, so nothing that matters hides under them */
  inset?: { left: number; right: number; bottom: number };
  /** smaller marks, for a whole-city view */
  compact?: boolean;
  /** where on the height the centre sits, 0 to 1 */
  anchorY?: number;
  /** with `fit`: pixels to keep free above and below, for labels on the map */
  pad?: { top: number; bottom: number };
};

export type CityMap = {
  update(scene: MapScene): void;
  setCamera(camera: Camera): void;
  /** tap the map to choose a place */
  onTap(listener: ((p: Position) => void) | null): void;
  /** let the person drag and pinch the map; called with the new centre, `done` when the finger lifts */
  onMove(listener: ((centre: Position, done: boolean) => void) | null): void;
  destroy(): void;
};
