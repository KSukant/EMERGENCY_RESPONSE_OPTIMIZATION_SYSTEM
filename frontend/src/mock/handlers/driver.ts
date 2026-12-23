import { CrewReport, DriverStep, Position, ProblemKind } from '@/shared/api/contract';
import { acceptOffer, crewReport, driverStep, problem, rejectOffer, setDuty } from '../engine/actions';
import { busyWith } from '../engine/choose';
import { tick } from '../engine/tick';
import { Fail, type AmbulanceRec } from '../engine/types';
import { caseFor } from './cases';
import { need, type Ctx, type Route } from './router';
import { detailView, driverView } from './views';

/** Each driver account has its own ambulance. Reporting in marks the driver as present. */
function mineAmbulance(ctx: Ctx): AmbulanceRec {
  const u = need(ctx, 'driver');
  const a = ctx.s.ambulances.find((x) => x.id === u.ambulanceId);
  if (!a) throw new Fail(404, 'no_ambulance', 'No ambulance is given to this account.');
  if (ctx.s.flags.offlineAmbulanceId !== a.id) {
    a.humanSeenAt = ctx.now;
    a.lastSeenAt = ctx.now;
  }
  return a;
}

const actionId = (ctx: Ctx) => String(ctx.body.actionId ?? '') || `${ctx.now}`;

function answer(ctx: Ctx, fn: typeof acceptOffer | typeof rejectOffer) {
  const a = mineAmbulance(ctx);
  fn(ctx.s, ctx.params.id, a.id, ctx.now);
  tick(ctx.s, ctx.now);
  return driverView(ctx.s, a, ctx.now);
}

export const driverRoutes: Route[] = [
  ['GET', '/ambulances/me', (ctx) => driverView(ctx.s, mineAmbulance(ctx), ctx.now)],
  [
    'POST',
    '/ambulances/me/duty',
    (ctx) => {
      const a = mineAmbulance(ctx);
      const on = ctx.body.onDuty === true;
      if (!on && busyWith(ctx.s, a.id))
        throw new Fail(409, 'on_a_case', 'Finish the case before going off duty.');
      setDuty(ctx.s, a, on, ctx.user!.name, ctx.now);
      tick(ctx.s, ctx.now);
      return driverView(ctx.s, a, ctx.now);
    },
  ],
  [
    'POST',
    '/ambulances/me/position',
    (ctx) => {
      const a = mineAmbulance(ctx);
      a.source = ctx.body.source === 'gps' ? 'gps' : 'sim';
      const position = Position.safeParse(ctx.body.position);
      if (a.source === 'gps' && position.success) {
        a.position = position.data;
        if (typeof ctx.body.heading === 'number') a.heading = ctx.body.heading;
      }
    },
  ],
  ['POST', '/offers/:id/accept', (ctx) => answer(ctx, acceptOffer)],
  ['POST', '/offers/:id/reject', (ctx) => answer(ctx, rejectOffer)],
  [
    'POST',
    '/cases/:id/status',
    (ctx) => {
      need(ctx, 'driver');
      const c = caseFor(ctx);
      const step = DriverStep.safeParse(ctx.body.step);
      if (!step.success) throw new Fail(422, 'invalid_request', 'Unknown step.');
      driverStep(ctx.s, c, step.data, actionId(ctx), ctx.now);
      return detailView(ctx.s, c, ctx.now);
    },
  ],
  [
    'POST',
    '/cases/:id/crew-report',
    (ctx) => {
      need(ctx, 'driver');
      const c = caseFor(ctx);
      const report = CrewReport.safeParse(ctx.body);
      if (!report.success) throw new Fail(422, 'invalid_request', 'The note is too long.');
      crewReport(ctx.s, c, report.data, actionId(ctx), ctx.now);
      return detailView(ctx.s, c, ctx.now);
    },
  ],
  [
    'POST',
    '/cases/:id/problem',
    (ctx) => {
      const a = mineAmbulance(ctx);
      const c = caseFor(ctx);
      const kind = ProblemKind.safeParse(ctx.body.kind);
      if (!kind.success) throw new Fail(422, 'invalid_request', 'Unknown problem.');
      problem(
        ctx.s,
        c,
        a,
        {
          kind: kind.data,
          callAttempted: ctx.body.callAttempted === true,
          callAnswered: ctx.body.callAnswered === true,
          note: String(ctx.body.note ?? ''),
          actionId: actionId(ctx),
        },
        ctx.now,
      );
      tick(ctx.s, ctx.now);
      return detailView(ctx.s, c, ctx.now);
    },
  ],
];
