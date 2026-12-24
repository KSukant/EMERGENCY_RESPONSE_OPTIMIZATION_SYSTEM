import type { DemoState, UserRec } from '../engine/types';
import { Fail } from '../engine/types';

export type DemoRequest = {
  method: string;
  path: string;
  body?: unknown;
  token?: string | null;
  /** what a real server would read from its secure cookies */
  cookie: { userId: string | null; guestCases: string[] };
};
export type DemoResponse = { status: number; body: unknown; setCookie?: Partial<DemoRequest['cookie']> };

export type Ctx = {
  s: DemoState;
  now: number;
  body: Record<string, unknown>;
  params: Record<string, string>;
  query: URLSearchParams;
  user: UserRec | null;
  cookie: DemoRequest['cookie'];
  setCookie: (c: Partial<DemoRequest['cookie']>) => void;
};
export type Route = [method: string, pattern: string, handler: (ctx: Ctx) => unknown];

export const ACCESS_MS = 15 * 60_000;
export const tokenFor = (userId: string, now: number) => `demo.${userId}.${now + ACCESS_MS}`;

function userFrom(s: DemoState, token: string | null | undefined, now: number) {
  if (!token) return null;
  const [, id, until] = token.split('.');
  if (Number(until) < now) throw new Fail(401, 'expired', 'Please log in again.');
  const u = s.users.find((x) => x.id === id) ?? null;
  if (u && !u.active) throw new Fail(401, 'account_off', 'This account is switched off.');
  return u;
}

export function need(ctx: Ctx, ...roles: UserRec['role'][]): UserRec {
  if (!ctx.user) throw new Fail(401, 'not_logged_in', 'Please log in.');
  if (roles.length && !roles.includes(ctx.user.role))
    throw new Fail(403, 'wrong_role', 'This account cannot do that.');
  return ctx.user;
}

export function needAdmin(ctx: Ctx): UserRec {
  const u = need(ctx, 'control');
  if (!u.isAdmin) throw new Fail(403, 'not_admin', 'Only an admin can do that.');
  return u;
}

export const text = (v: unknown) => (typeof v === 'string' ? v : '');

function match(pattern: string, path: string) {
  const a = pattern.split('/');
  const b = path.split('/');
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

export function handle(s: DemoState, routes: Route[], req: DemoRequest, now = Date.now()): DemoResponse {
  let setCookie: DemoResponse['setCookie'];
  const [path, search = ''] = req.path.split('?');
  try {
    for (const [method, pattern, handler] of routes) {
      const params = method === req.method ? match(pattern, path) : null;
      if (!params) continue;
      const open = ['/auth/', '/dev/', '/city/'].some((p) => path.startsWith(p));
      const ctx: Ctx = {
        s,
        now,
        params,
        query: new URLSearchParams(search),
        body: (req.body ?? {}) as Record<string, unknown>,
        user: open ? null : userFrom(s, req.token, now),
        cookie: req.cookie,
        setCookie: (c) => (setCookie = { ...setCookie, ...c }),
      };
      return { status: 200, body: handler(ctx) ?? { ok: true }, setCookie };
    }
    return { status: 404, body: { error: { code: 'not_found', message: 'Not found.' } } };
  } catch (e) {
    if (e instanceof Fail)
      return {
        status: e.status,
        body: { error: { code: e.code, message: e.message, ...e.extra } },
        setCookie,
      };
    return {
      status: 500,
      body: { error: { code: 'server_error', message: 'Something went wrong on the server.' } },
    };
  }
}
