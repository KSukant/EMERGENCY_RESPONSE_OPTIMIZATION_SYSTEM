import type { LiveEvent } from './contract';

/** How requests leave the app: the demo server in the browser, or a real backend. */
export type Transport = {
  request(req: {
    method: string;
    path: string;
    body?: unknown;
    token: string | null;
  }): Promise<{ status: number; body: unknown }>;
  subscribe(listener: (e: LiveEvent) => void): () => void;
};
