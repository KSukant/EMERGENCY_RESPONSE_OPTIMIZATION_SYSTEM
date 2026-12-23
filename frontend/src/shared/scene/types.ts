import type { Role } from '@/shared/api/contract';

export type SceneView = Role | 'home';

export type SceneWords = {
  pin: string;
  asking: string;
  held: string;
  calling: string;
  ready: string;
  received: string;
  aboard: string;
  free: string;
  noBed: string;
  away: (minutes: number) => string;
  toHospital: (minutes: number) => string;
  beds: (count: number) => string;
};

export type SceneOptions = {
  stage: HTMLElement;
  /** the login panel, so the city is framed beside it */
  panel: HTMLElement;
  words: SceneWords;
  playing: boolean;
};

export type CityScene = {
  look(role: Role | null): void;
  push(on: boolean): void;
  play(on: boolean): void;
  dispose(): void;
};
