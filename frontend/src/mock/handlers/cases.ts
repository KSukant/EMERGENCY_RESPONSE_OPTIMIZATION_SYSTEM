import { CaseExtras, SosRequest, SavedPerson } from '@/shared/api/contract';
import { cancelCase, closeCase, createCase, updateCase } from '../engine/actions';
import { isOpen, log } from '../engine/core';
import { say } from '../engine/strings';
import { audit } from '../engine/audit';
import { override } from '../engine/override';
import { ambulanceOptions, hospitalOptions } from '../engine/options';
import { appeal } from '../engine/review';
import { tick } from '../engine/tick';
import { Fail, type CaseRec } from '../engine/types';
import { need, text, type Ctx, type Route } from './router';
import { ambulanceView, caseView, detailView, hospitalView, liveView, userView } from './views';

/** The case, if this caller is allowed to see it. */
export function caseFor(ctx: Ctx): CaseRec {
  const c = ctx.s.cases.find((x) => x.id === ctx.params.id);
  if (!c) throw new Fail(404, 'not_found', 'That case does not exist.');
  const u = ctx.user;
  const allowed =
    ctx.cookie.guestCases.includes(c.id) ||
    (u?.role === 'patient' && c.ownerId === u.id) ||
    (u?.role === 'driver' && c.ambulanceId === u.ambulanceId) ||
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
    driver: (c) => c.ambulanceId === u.ambulanceId && c.state !== 'offered',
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
  if (isOpen(c)) return liveView(ctx.s, c, ctx.now);
  if (c.state !== 'closed')
    throw new Fail(410, 'link_closed', 'This case has closed, so the live link has stopped.');
  // Received: the family may see that it ended well, but no longer where anyone was.
  const view = liveView(ctx.s, c, ctx.now);
  const end = view.hospital?.position ?? view.position;
  return { ...view, position: end, ambulance: null, legToPatient: null, legToHospital: null };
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
      if (ctx.user && !['patient', 'control'].includes(ctx.user.role))
        throw new Fail(403, 'wrong_role', 'Only the caller or the control room can cancel.');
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
      appeal(ctx.s, ctx.params.id, u, text(ctx.body.text));
      log(
        ctx.s,
        ctx.s.cases.find((c) => c.id === ctx.params.id)!,
        'appeal',
        u.name,
        say.appeal,
        ctx.now,
      );
      return userView(u);
    },
  ],
  [
    'POST',
    '/cases/:id/received',
    (ctx) => {
      const u = need(ctx, 'hospital', 'control');
      const c = caseFor(ctx);
      if (c.state !== 'handed_over') throw new Fail(409, 'not_arrived', 'The ambulance has not arrived yet.');
      closeCase(ctx.s, c, ctx.now);
      audit(ctx.s, ctx.now, {
        by: u.name,
        action: 'received',
        entity: 'case',
        entityId: c.id,
        caseId: c.id,
        before: 'at the hospital',
        after: 'received',
        reason: '',
      });
      return detailView(ctx.s, c, ctx.now);
    },
  ],
  [
    'GET',
    '/cases/:id/options',
    (ctx) => {
      need(ctx, 'control');
      const c = caseFor(ctx);
      return { ambulances: ambulanceOptions(ctx.s, c, ctx.now), hospitals: hospitalOptions(ctx.s, c) };
    },
  ],
  [
    'POST',
    '/cases/:id/override',
    (ctx) => {
      const u = need(ctx, 'control');
      const c = caseFor(ctx);
      override(
        ctx.s,
        c,
        {
          ambulanceId: text(ctx.body.ambulanceId),
          hospitalId: text(ctx.body.hospitalId),
          reason: text(ctx.body.reason),
        },
        u,
        ctx.now,
      );
      return detailView(ctx.s, c, ctx.now);
    },
  ],
  ['GET', '/ambulances', (ctx) => (need(ctx, 'control', 'hospital'), ctx.s.ambulances.map(ambulanceView))],
  [
    'GET',
    '/hospitals',
    (ctx) => {
      const u = need(ctx, 'control', 'hospital');
      // staff see their own hospital only
      return ctx.s.hospitals.filter((h) => u.role === 'control' || h.id === u.hospitalId).map(hospitalView);
    },
  ],
];
