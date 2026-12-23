import { CaseExtras, SosRequest, SavedPerson } from '@/shared/api/contract';
import { cancelCase, createCase, updateCase } from '../engine/actions';
import { isOpen, log } from '../engine/core';
import { say } from '../engine/strings';
import { tick } from '../engine/tick';
import { Fail, type CaseRec } from '../engine/types';
import { need, type Ctx, type Route } from './router';
import { ambulanceView, caseView, detailView, liveView, userView } from './views';

/** The case, if this caller is allowed to see it. */
export function caseFor(ctx: Ctx): CaseRec {
  const c = ctx.s.cases.find((x) => x.id === ctx.params.id);
  if (!c) throw new Fail(404, 'not_found', 'That case does not exist.');
  const u = ctx.user;
  const allowed =
    ctx.cookie.guestCases.includes(c.id) ||
    (u?.role === 'patient' && c.ownerId === u.id) ||
    (u?.role === 'driver' && c.ambulanceId === 'a07') ||
    (u?.role === 'hospital' && c.hospitalId === u.hospitalId) ||
    u?.role === 'control';
  if (!allowed) throw new Fail(403, 'not_yours', 'You cannot see this case.');
  return c;
}

const newestFirst = (a: CaseRec, b: CaseRec) => b.times.new! - a.times.new!;

function mine(ctx: Ctx) {
  const u = need(ctx);
  const filter: Record<typeof u.role, (c: CaseRec) => boolean> = {
    patient: (c) => c.ownerId === u.id,
    driver: (c) => c.ambulanceId === 'a07' && c.state !== 'offered',
    hospital: (c) => c.hospitalId === u.hospitalId && isOpen(c),
    control: isOpen,
  };
  return ctx.s.cases
    .filter(filter[u.role])
    .sort(newestFirst)
    .map((c) => caseView(ctx.s, c, ctx.now));
}

function send(ctx: Ctx) {
  const req = SosRequest.partial().safeParse(ctx.body);
  if (!req.success) throw new Fail(422, 'invalid_request', 'Some details are missing or wrong.');
  if (ctx.user && ctx.user.role !== 'patient')
    throw new Fail(403, 'wrong_role', 'Staff accounts cannot send an SOS.');
  const c = createCase(ctx.s, req.data, ctx.user, ctx.now);
  if (!ctx.user) ctx.setCookie({ guestCases: [...new Set([...ctx.cookie.guestCases, c.id])] });
  tick(ctx.s, ctx.now);
  return detailView(ctx.s, c, ctx.now);
}

function shared(ctx: Ctx) {
  const c = ctx.s.cases.find((x) => x.shareToken === ctx.params.token);
  if (!c) throw new Fail(404, 'not_found', 'This link does not work.');
  if (!isOpen(c)) throw new Fail(410, 'link_closed', 'This case has closed, so the live link has stopped.');
  return liveView(ctx.s, c, ctx.now);
}

export const caseRoutes: Route[] = [
  ['POST', '/cases', send],
  ['GET', '/cases', mine],
  ['GET', '/cases/:id', (ctx) => detailView(ctx.s, caseFor(ctx), ctx.now)],
  [
    'PATCH',
    '/cases/:id',
    (ctx) => {
      const c = caseFor(ctx);
      const extras = CaseExtras.safeParse(ctx.body);
      if (!extras.success) throw new Fail(422, 'invalid_request', 'Some details are missing or wrong.');
      updateCase(c, extras.data);
      return detailView(ctx.s, c, ctx.now);
    },
  ],
  [
    'POST',
    '/cases/:id/cancel',
    (ctx) => {
      const c = caseFor(ctx);
      if (ctx.user && ctx.user.role !== 'patient')
        throw new Fail(403, 'wrong_role', 'Only the caller can cancel.');
      cancelCase(ctx.s, c, String(ctx.body.reason ?? 'No reason given').slice(0, 120), ctx.now);
      return detailView(ctx.s, c, ctx.now);
    },
  ],
  [
    'POST',
    '/cases/:id/share',
    (ctx) => {
      const c = caseFor(ctx);
      if (!isOpen(c)) throw new Fail(410, 'link_closed', 'This case has closed.');
      c.shareToken ??= `${c.id}-${Math.abs((ctx.now * 31) % 1e9).toString(36)}`;
      return { token: c.shareToken };
    },
  ],
  ['GET', '/live/:token', shared],
  ['GET', '/me', (ctx) => userView(need(ctx))],
  [
    'PATCH',
    '/me',
    (ctx) => {
      const u = need(ctx, 'patient');
      const people = SavedPerson.array().max(3).safeParse(ctx.body.savedPeople);
      if (!people.success) throw new Fail(422, 'invalid_request', 'Check the saved people.');
      u.savedPeople = people.data;
      return userView(u);
    },
  ],
  [
    'POST',
    '/reports/:id/appeal',
    (ctx) => {
      const u = need(ctx, 'patient');
      const report = u.fakeReports.find((r) => r.caseId === ctx.params.id);
      const c = ctx.s.cases.find((x) => x.id === ctx.params.id);
      if (!report || !c) throw new Fail(404, 'not_found', 'There is no fake mark to appeal.');
      report.appealed = true;
      log(ctx.s, c, 'appeal', u.name, say.appeal, ctx.now);
      return userView(u);
    },
  ],
  ['GET', '/ambulances', (ctx) => (need(ctx, 'control', 'hospital'), ctx.s.ambulances.map(ambulanceView))],
  ['GET', '/hospitals', (ctx) => (need(ctx, 'control', 'hospital'), ctx.s.hospitals)],
];
