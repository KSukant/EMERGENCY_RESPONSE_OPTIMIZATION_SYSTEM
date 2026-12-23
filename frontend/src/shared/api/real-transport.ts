import { LiveEvent } from './contract';
import type { Transport } from './transport';

export function createRealTransport(base: string): Transport {
  return {
    async request({ method, path, body, token }) {
      const res = await fetch(base + path, {
        method,
        credentials: 'include',
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      return { status: res.status, body: await res.json().catch(() => null) };
    },
    subscribe(listener) {
      const socket = new WebSocket(`${base.replace(/^http/, 'ws')}/ws`);
      socket.onmessage = (m) => {
        const event = LiveEvent.safeParse(JSON.parse(String(m.data)));
        if (event.success) listener(event.data);
      };
      return () => socket.close();
    },
  };
}
