/** The control room and the admin desk. */
import { Role } from '@/shared/api/contract';
import { audit } from '../engine/audit';
import { badgeFor } from '../engine/badge';
import { freeBeds, WARD_SIZE } from '../engine/beds';
import { exampleCompare, liveCompare } from '../engine/compare';
import { isOpen } from '../engine/core';
import { decide, decideAppeal } from '../engine/review';
import { tick } from '../engine/tick';
import { Fail, type DemoState, type UserRec } from '../engine/types';
import { need, needAdmin, text, type Ctx, type Route } from './router';
import { ambulanceView, caseView, hospitalView, userView } from './views';

function board(ctx: Ctx) {
  need(ctx, 'control');
  const { s, now } = ctx;
  const cases = s.cases.filter(isOpen);
  const busy = new Map(cases.filter((c) => c.ambulanceId).map((c) => [c.ambulanceId, c.id]));
  const waits = cases
    .filter((c) => ['new', 'finding_ambulance', 'offered', 'to_patient'].includes(c.state))
    .map((c) => ((now - c.times.new!) * s.speed) / 60_000);
  return {
    cases: cases.map((c) => caseView(s, c, now)),
    ambulances: s.ambulances.map((a) => ({ ...ambulanceView(a), caseId: busy.get(a.id) ?? null })),
    hospitals: s.hospitals.map(hospitalView),
    alerts: s.alerts.filter((a) => a.doneAt === null),
    totals: {
      freeAmbulances: s.ambulances.filter((a) => a.onDuty && now - a.lastSeenAt < 60_000 && !busy.has(a.id))
        .length,
      freeBeds: s.hospitals.reduce(
        (n, h) =>
          n + Object.keys(WARD_SIZE).reduce((m, w) => m + freeBeds(h, w as keyof typeof WARD_SIZE), 0),
        0,
      ),
      openCases: cases.length,
      longestWait: Math.floor(Math.max(0, ...waits)),
    },
  };
}

function alertDone(ctx: Ctx) {
  const u = need(ctx, 'control');
  const alert = ctx.s.alerts.find((a) => a.id === ctx.params.id);
  if (!alert) throw new Fail(404, 'not_found', 'That alert does not exist.');
  alert.doneAt ??= ctx.now;
  const c = ctx.s.cases.find((x) => x.id === alert.caseId);
  // the caller has been spoken to: the ambulance need not wait any longer
  if (c && alert.kind === 'second_warning') c.redCleared = true;
  audit(ctx.s, ctx.now, {
    by: u.name,
    action: 'alert_done',
    entity: 'alert',
    entityId: alert.id,
    caseId: alert.caseId,
    before: alert.kind,
    after: 'handled',
    reason: '',
  });
  tick(ctx.s, ctx.now);
  return board(ctx);
}

const users = (s: DemoState) => s.users.map(userView);

function createUser(ctx: Ctx) {
  const admin = needAdmin(ctx);
  const { s } = ctx;
  const name = text(ctx.body.name).trim().slice(0, 80);
  const phone = text(ctx.body.phone);
  const password = text(ctx.body.password);
  const role = Role.safeParse(ctx.body.role);
  if (!name || !/^\d{10}$/.test(phone) || password.length < 8 || !role.success || role.data === 'patient')
    throw new Fail(
      422,
      'invalid_request',
      'Give a name, a 10 digit phone, a password of 8 or more and a role.',
    );
  if (s.users.some((u) => u.phone === phone))
    throw new Fail(409, 'phone_taken', 'This phone number already has an account.');
  const hospital = s.hospitals.find((h) => h.id === text(ctx.body.hospitalId));
  if (role.data === 'hospital' && !hospital) throw new Fail(422, 'invalid_request', 'Choose a hospital.');
  const spare =
    role.data === 'driver'
      ? s.ambulances.find((a) => !s.users.some((u) => u.ambulanceId === a.id))
      : undefined;
  if (role.data === 'driver' && !spare) throw new Fail(409, 'no_ambulance', 'Every ambulance has a driver.');
  const u: UserRec = {
    id: `u${++s.seq}`,
    name,
    phone,
    password,
    role: role.data,
    badge: badgeFor({ fakeCount: 0, trueCount: 0 }),
    fakeCount: 0,
    trueCount: 0,
    trueSinceFake: 0,
    lockedUntil: null,
    savedPeople: [],
    hospitalId: role.data === 'hospital' ? hospital!.id : null,
    fakeReports: [],
    isAdmin: false,
    active: true,
    ambulanceId: spare?.id ?? null,
  };
  if (spare) {
    spare.driverName = name;
    spare.driverPhone = phone;
  }
  s.users.push(u);
  audit(s, ctx.now, {
    by: admin.name,
    action: 'account_create',
    entity: 'user',
    entityId: u.id,
    caseId: null,
    before: '',
    after: `${u.name}, ${u.role}`,
    reason: '',
  });
  return users(s);
}

function setActive(ctx: Ctx) {
  const admin = needAdmin(ctx);
  const u = ctx.s.users.find((x) => x.id === ctx.params.id);
  if (!u) throw new Fail(404, 'not_found', 'That account does not exist.');
  if (u.id === admin.id) throw new Fail(409, 'own_account', 'You cannot switch off your own account.');
  const active = ctx.body.active === true;
  if (u.active !== active) {
    audit(ctx.s, ctx.now, {
      by: admin.name,
      action: active ? 'account_on' : 'account_off',
      entity: 'user',
      entityId: u.id,
      caseId: null,
      before: u.active ? 'on' : 'off',
      after: active ? 'on' : 'off',
      reason: '',
    });
    u.active = active;
    const a = ctx.s.ambulances.find((x) => x.id === u.ambulanceId);
    if (a && !active) a.humanSeenAt = 0;
  }
  return users(ctx.s);
}

function reviews(ctx: Ctx) {
  needAdmin(ctx);
  const { s } = ctx;
  return [...s.reviews].reverse().map((r) => {
    const c = s.cases.find((x) => x.id === r.caseId)!;
    const u = s.users.find((x) => x.id === c.ownerId);
    return {
      ...r,
      type: c.type,
      address: c.address,
      at: c.times.new!,
      caller: u ? { name: u.name, phone: u.phone, fakeCount: u.fakeCount, trueCount: u.trueCount } : null,
    };
  });
}

function auditLog(ctx: Ctx) {
  needAdmin(ctx);
  const q = (k: string) => (ctx.query.get(k) ?? '').toLowerCase();
  return [...ctx.s.audit]
    .reverse()
    .filter(
      (e) =>
        (!q('person') || e.by.toLowerCase().includes(q('person'))) &&
        (!q('case') || (e.caseId ?? '').toLowerCase() === q('case')) &&
        (!q('action') || e.action === q('action')),
    );
}

export const controlRoutes: Route[] = [
  ['GET', '/control/board', board],
  ['POST', '/alerts/:id/done', alertDone],
  [
    'GET',
    '/match/compare',
    (ctx) => {
      need(ctx, 'control');
      return ctx.query.get('example') ? exampleCompare() : liveCompare(ctx.s, ctx.now);
    },
  ],
  [
    'GET',
    '/users',
    (ctx) => {
      needAdmin(ctx);
      const q = (ctx.query.get('q') ?? '').toLowerCase();
      return users(ctx.s).filter((u) => !q || u.name.toLowerCase().includes(q) || u.phone.includes(q));
    },
  ],
  ['POST', '/users', createUser],
  ['POST', '/users/:id/active', setActive],
  ['GET', '/fake-reviews', reviews],
  [
    'POST',
    '/fake-reviews/:id/decide',
    (ctx) => {
      const admin = needAdmin(ctx);
      decide(ctx.s, ctx.params.id, ctx.body.decision === 'fake', text(ctx.body.note), admin, ctx.now);
      return reviews(ctx);
    },
  ],
  [
    'POST',
    '/fake-reviews/:id/appeal',
    (ctx) => {
      const admin = needAdmin(ctx);
      decideAppeal(ctx.s, ctx.params.id, ctx.body.decision === 'remove', text(ctx.body.note), admin, ctx.now);
      return reviews(ctx);
    },
  ],
  ['GET', '/audit-log', auditLog],
];
