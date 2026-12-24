import { setDuty } from '../engine/actions';
import { Fail, type UserRec } from '../engine/types';
import { DEMO_PHONES } from '../seed/seed';
import { badgeFor } from '../engine/badge';
import { text, tokenFor, type Ctx, type Route } from './router';
import { userView } from './views';

const WAIT = 30_000;

function session(ctx: Ctx, u: UserRec) {
  if (!u.active) throw new Fail(403, 'account_off', 'This account is switched off. Ask an admin.');
  ctx.setCookie({ userId: u.id });
  return { accessToken: tokenFor(u.id, ctx.now), user: userView(u) };
}

function login(ctx: Ctx) {
  const phone = text(ctx.body.phone);
  const tries = (ctx.s.attempts[phone] ??= { count: 0, until: 0 });
  const wait = () =>
    new Fail(429, 'too_many', 'Too many wrong tries. Wait a little.', {
      retryAfter: Math.ceil((tries.until - ctx.now) / 1000),
    });
  if (tries.until > ctx.now) throw wait();
  const u = ctx.s.users.find((x) => x.phone === phone && x.password === ctx.body.password);
  if (!u) {
    tries.count += 1;
    if (tries.count >= 5) {
      tries.count = 0;
      tries.until = ctx.now + WAIT;
      throw wait();
    }
    throw new Fail(401, 'wrong_login', 'That phone number or password is not right.');
  }
  delete ctx.s.attempts[phone];
  return session(ctx, u);
}

function signup(ctx: Ctx) {
  const phone = text(ctx.body.phone);
  const name = text(ctx.body.name).trim();
  const password = text(ctx.body.password);
  if (!name || !/^\d{10}$/.test(phone) || password.length < 8)
    throw new Fail(422, 'invalid_request', 'Check the details and try again.');
  if (ctx.s.users.some((u) => u.phone === phone))
    throw new Fail(409, 'phone_taken', 'This phone number already has an account.');
  const last = ctx.s.pending[phone];
  if (last && last.resendAt > ctx.now) {
    throw new Fail(429, 'too_soon', 'Wait before asking for a new code.', {
      retryAfter: Math.ceil((last.resendAt - ctx.now) / 1000),
    });
  }
  const code = String(100_000 + ((ctx.now * 7919) % 900_000));
  ctx.s.pending[phone] = { name, password, code, resendAt: ctx.now + WAIT };
  return { phone, demoCode: code, resendAt: ctx.now + WAIT };
}

function verify(ctx: Ctx) {
  const phone = text(ctx.body.phone);
  const p = ctx.s.pending[phone];
  if (!p || p.code !== ctx.body.code) throw new Fail(422, 'wrong_code', 'That code is not right.');
  delete ctx.s.pending[phone];
  const u: UserRec = {
    id: `u${++ctx.s.seq}`,
    name: p.name,
    phone,
    password: p.password,
    role: 'patient',
    badge: badgeFor({ fakeCount: 0, trueCount: 0 }),
    fakeCount: 0,
    trueCount: 0,
    trueSinceFake: 0,
    lockedUntil: null,
    savedPeople: [{ id: 'self', relation: 'self', name: p.name }],
    hospitalId: null,
    fakeReports: [],
    isAdmin: false,
    active: true,
    ambulanceId: null,
  };
  ctx.s.users.push(u);
  return session(ctx, u);
}

export const authRoutes: Route[] = [
  ['POST', '/auth/login', login],
  ['POST', '/auth/signup', signup],
  ['POST', '/auth/verify', verify],
  [
    'POST',
    '/auth/refresh',
    (ctx) => {
      const u = ctx.s.users.find((x) => x.id === ctx.cookie.userId);
      if (!u) throw new Fail(401, 'not_logged_in', 'Please log in.');
      return session(ctx, u);
    },
  ],
  [
    // Open portals only: the tab left a portal. The engine takes over its part; duty and cases stay.
    'POST',
    '/auth/leave',
    (ctx) => {
      const u = ctx.s.users.find((x) => x.id === ctx.cookie.userId);
      const mine = ctx.s.ambulances.find((x) => x.id === u?.ambulanceId);
      if (mine) mine.humanSeenAt = 0;
      const h = ctx.s.hospitals.find((x) => x.id === u?.hospitalId);
      if (h) h.humanSeenAt = 0;
      ctx.setCookie({ userId: null });
    },
  ],
  [
    'POST',
    '/auth/logout',
    (ctx) => {
      const u = ctx.s.users.find((x) => x.id === ctx.cookie.userId);
      const mine = ctx.s.ambulances.find((x) => x.id === u?.ambulanceId);
      if (mine) {
        setDuty(ctx.s, mine, false, u!.name, ctx.now);
        mine.humanSeenAt = 0;
      }
      // the simulator takes over a hospital nobody is watching
      const h = ctx.s.hospitals.find((x) => x.id === u?.hospitalId);
      if (h) h.humanSeenAt = 0;
      ctx.setCookie({ userId: null });
    },
  ],
  [
    'POST',
    '/auth/demo/:role',
    (ctx) => {
      const phone = DEMO_PHONES[ctx.params.role as keyof typeof DEMO_PHONES];
      const u = ctx.s.users.find((x) => x.phone === phone);
      if (!u) throw new Fail(404, 'not_found', 'No built-in account for that.');
      return session(ctx, u);
    },
  ],
];
