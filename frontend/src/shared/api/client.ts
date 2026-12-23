/** The one door to the server. Every answer is checked against the contract. */
import type { z } from 'zod';
import { ApiErrorBody, Session, type LiveEvent } from './contract';
import type { Transport } from './transport';

export class ApiError extends Error {
  status: number;
  code: string;
  retryAfter?: number;
  until?: number;
  constructor(status: number, body: unknown) {
    const parsed = ApiErrorBody.safeParse(body);
    super(parsed.success ? parsed.data.error.message : 'Something went wrong.');
    this.status = status;
    this.code = parsed.success ? parsed.data.error.code : 'unknown';
    if (parsed.success) ({ retryAfter: this.retryAfter, until: this.until } = parsed.data.error);
  }
}

let transport: Promise<Transport>;
/** Kept in memory only. */
let token: string | null = null;
let onExpired: () => void = () => {};

export const setTransport = (t: Promise<Transport>) => (transport = t);
export const setToken = (t: string | null) => (token = t);
export const onSessionExpired = (fn: () => void) => (onExpired = fn);

export async function api<T>(method: string, path: string, schema: z.ZodType<T>, body?: unknown): Promise<T> {
  const t = await transport;
  const send = () =>
    t.request({ method, path, body, token }).catch(() => {
      // Status 0: the request never got an answer.
      throw new ApiError(0, {
        error: { code: 'offline', message: 'No connection. Check your signal and try again.' },
      });
    });
  let res = await send();
  if (res.status === 401 && !path.startsWith('/auth/')) {
    const again = await t.request({ method: 'POST', path: '/auth/refresh', token: null });
    const session = Session.safeParse(again.body);
    if (again.status === 200 && session.success) {
      token = session.data.accessToken;
      res = await send();
    } else {
      token = null;
      onExpired();
    }
  }
  if (res.status >= 400) throw new ApiError(res.status, res.body);
  const answer = schema.safeParse(res.body);
  if (!answer.success)
    throw new ApiError(502, {
      error: { code: 'bad_response', message: 'The server sent something unexpected.' },
    });
  return answer.data;
}

export function subscribe(listener: (e: LiveEvent) => void) {
  let stop: (() => void) | null = null;
  let done = false;
  void transport.then((t) => {
    if (!done) stop = t.subscribe(listener);
  });
  return () => {
    done = true;
    stop?.();
  };
}
