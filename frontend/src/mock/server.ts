/**
 * The demo server. One tab holds the engine (Web Lock); the others ask it over a BroadcastChannel.
 * If that tab closes, the lock passes on and the next tab loads the saved state.
 */
import type { LiveEvent } from '@/shared/api/contract';
import type { Transport } from '@/shared/api/transport';
import type { DemoRequest, DemoResponse } from './handlers/router';
import { createHost, type Host } from './host';

type Message =
  | { kind: 'request'; id: string; req: DemoRequest }
  | { kind: 'response'; id: string; res: DemoResponse }
  | { kind: 'event'; event: LiveEvent };

const SPEED = Number(import.meta.env.VITE_DEMO_SPEED) || 10;
/** Session storage belongs to one tab, so each tab keeps its own role. */
const USER_KEY = 'eros.demo.session';
const GUEST_KEY = 'eros.demo.guest';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function createDemoTransport(): Transport {
  const channel = new BroadcastChannel('eros-demo');
  const listeners = new Set<(e: LiveEvent) => void>();
  const waiting = new Map<string, (res: DemoResponse) => void>();
  const seen = new Map<string, Promise<DemoResponse>>();
  let host: Promise<Host> | null = null;

  const publish = (event: LiveEvent) => {
    listeners.forEach((l) => l(event));
    channel.postMessage({ kind: 'event', event } satisfies Message);
  };

  const lead = () => {
    host = createHost(SPEED, publish);
    void host.then((h) => setInterval(() => void h.step(), 1000));
  };
  /** Settles once this tab knows whether it runs the engine, so the first request does not wait. */
  const decided = new Promise<void>((done) => {
    if (!navigator.locks) {
      lead();
      return done();
    }
    const hold = () => {
      lead();
      done();
      return new Promise<never>(() => {});
    };
    void navigator.locks.request('eros-demo-engine', { ifAvailable: true }, (lock) => {
      if (lock) return hold();
      done();
      void navigator.locks.request('eros-demo-engine', hold);
    });
  });

  channel.onmessage = async ({ data }: MessageEvent<Message>) => {
    if (data.kind === 'event') listeners.forEach((l) => l(data.event));
    else if (data.kind === 'response') waiting.get(data.id)?.(data.res);
    else if (host) {
      // Remembered only long enough to answer a repeat of the same request.
      if (!seen.has(data.id)) {
        seen.set(
          data.id,
          host.then((h) => h.request(data.req)),
        );
        setTimeout(() => seen.delete(data.id), 15_000);
      }
      channel.postMessage({ kind: 'response', id: data.id, res: await seen.get(data.id)! } satisfies Message);
    }
  };

  /** Ask the engine tab, retrying while leadership is changing hands. */
  async function ask(req: DemoRequest): Promise<DemoResponse> {
    await decided;
    const id = crypto.randomUUID();
    const reply = new Promise<DemoResponse>((resolve) => waiting.set(id, resolve));
    try {
      for (let i = 0; i < 8; i++) {
        if (host) return await (await host).request(req);
        channel.postMessage({ kind: 'request', id, req } satisfies Message);
        const res = await Promise.race([reply, sleep(1200).then(() => null)]);
        if (res) return res;
      }
      return {
        status: 503,
        body: { error: { code: 'unavailable', message: 'The server is not answering.' } },
      };
    } finally {
      waiting.delete(id);
    }
  }

  const cookie = () => ({
    userId: sessionStorage.getItem(USER_KEY),
    guestCases: JSON.parse(sessionStorage.getItem(GUEST_KEY) ?? '[]') as string[],
  });

  const flags = async () =>
    (await ask({ method: 'GET', path: '/dev/flags', cookie: cookie() })).body as {
      slow?: boolean;
      serverError?: boolean;
    };

  return {
    async request({ method, path, body, token }) {
      if (!navigator.onLine) throw new TypeError('offline');
      const dev = path.startsWith('/dev/');
      const f = import.meta.env.DEV && !dev ? await flags() : {};
      await sleep((f.slow ? 3000 : 150) + Math.random() * (f.slow ? 2000 : 350));
      if (f.serverError)
        return {
          status: 500,
          body: { error: { code: 'server_error', message: 'The server had a problem.' } },
        };
      const res = await ask({ method, path, body, token, cookie: cookie() });
      if (res.setCookie?.userId !== undefined) {
        if (res.setCookie.userId) sessionStorage.setItem(USER_KEY, res.setCookie.userId);
        else sessionStorage.removeItem(USER_KEY);
      }
      if (res.setCookie?.guestCases)
        sessionStorage.setItem(GUEST_KEY, JSON.stringify(res.setCookie.guestCases));
      return { status: res.status, body: res.body };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
