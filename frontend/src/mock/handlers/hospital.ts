/** What signed-in hospital staff can do, only ever for their own hospital. */
import { Speciality, Ward } from '@/shared/api/contract';
import { PrepItem, RejectReason } from '@/shared/api/contract-desk';
import { audit } from '../engine/audit';
import { freeHeld, holdBed, setBed } from '../engine/beds';
import { needs } from '../engine/choose';
import { isOpen, log } from '../engine/core';
import { acceptRequest, changeHospital, rejectRequest, setPrep } from '../engine/hospital';
import { say } from '../engine/strings';
import { tick } from '../engine/tick';
import { Fail, type CaseRec, type HospitalRec } from '../engine/types';
import { need, text, type Ctx, type Route } from './router';
import { hospitalBoard } from './views';

const bad = () => new Fail(422, 'invalid_request', 'Some details are missing or wrong.');
const notYours = () => new Fail(403, 'not_yours', 'That belongs to another hospital.');

/** The staff member's own hospital. Asking also tells the server that someone is watching. */
function mine(ctx: Ctx): HospitalRec {
  const u = need(ctx, 'hospital');
  const h = ctx.s.hospitals.find((x) => x.id === u.hospitalId);
  if (!h) throw notYours();
  h.humanSeenAt = ctx.now;
  return h;
}

const board = (ctx: Ctx, h: HospitalRec) => (tick(ctx.s, ctx.now), hospitalBoard(ctx.s, h, ctx.now));

function record(
  ctx: Ctx,
  action: string,
  entity: string,
  id: string,
  before: string,
  after: string,
  caseId: string | null = null,
  reason = '',
) {
  audit(ctx.s, ctx.now, { by: ctx.user!.name, action, entity, entityId: id, caseId, before, after, reason });
}

function myCase(ctx: Ctx, h: HospitalRec, id: string): CaseRec {
  const c = ctx.s.cases.find((x) => x.id === id);
  if (!c || !isOpen(c)) throw new Fail(404, 'not_found', 'That case is not open.');
  if (c.hospitalId !== h.id) throw notYours();
  return c;
}

function answer(ctx: Ctx, accept: boolean) {
  const h = mine(ctx);
  const req = ctx.s.requests.find((r) => r.id === ctx.params.id);
  if (!req) throw new Fail(404, 'not_found', 'That request does not exist.');
  if (req.hospitalId !== h.id) throw notYours();
  if (req.answer !== 'pending' || req.expiresAt <= ctx.now)
    throw new Fail(409, 'request_gone', 'This request has already moved on.');
  const c = myCase(ctx, h, req.caseId);
  if (accept) acceptRequest(ctx.s, c, ctx.user!.name, ctx.now);
  else {
    const reason = RejectReason.safeParse(ctx.body.reason);
    if (!reason.success) throw new Fail(422, 'reason_required', 'Say why you cannot take the patient.');
    rejectRequest(ctx.s, c, reason.data, ctx.now);
  }
  return board(ctx, h);
}

/** Changing a bed. A held one needs a second yes, and the patient gets another or a new hospital. */
function bed(ctx: Ctx) {
  const h = mine(ctx);
  const b = h.beds.find((x) => x.id === ctx.params.id);
  if (!b) throw notYours();
  const state = text(ctx.body.state);
  if (state !== 'free' && state !== 'in_use') throw bad();
  const held = b.state === 'held' ? b.caseId : null;
  if (held && ctx.body.confirmHeld !== true)
    throw new Fail(409, 'bed_held', 'This bed is held for a patient on the way. Confirm to change it.');
  record(ctx, 'bed', 'bed', b.id, b.state, state, held);
  setBed(b, state, null, ctx.now);
  const c = held ? ctx.s.cases.find((x) => x.id === held && isOpen(x)) : undefined;
  if (c) {
    const ward = b.ward;
    // the bed just freed by hand must not be taken straight back
    b.state = 'in_use';
    freeHeld(h, c.id, ctx.now);
    const next = holdBed(h, ward, c.id, ctx.now);
    b.state = state;
    if (next) c.bedName = `${say.bed[next.ward]} ${next.number}`;
    else {
      log(ctx.s, c, 'alert', ctx.user!.name, say.bedTaken, ctx.now);
      changeHospital(ctx.s, c, ctx.now, say.bedLost(h.name));
    }
  }
  return board(ctx, h);
}

export const hospitalRoutes: Route[] = [
  ['GET', '/hospitals/me', (ctx) => board(ctx, mine(ctx))],
  [
    'GET',
    '/hospitals/me/history',
    (ctx) => {
      const h = mine(ctx);
      return ctx.s.cases
        .filter((c) => c.hospitalId === h.id && c.state === 'closed')
        .sort((a, b) => b.times.new! - a.times.new!)
        .map((c) => ({
          caseId: c.id,
          type: c.type,
          age: c.patient.age,
          sex: c.patient.sex,
          alertAt: c.alertAt,
          readyAt: c.readyAt,
          arrivedAt: c.times.handed_over ?? null,
        }));
    },
  ],
  [
    'POST',
    '/hospitals/me/accepting',
    (ctx) => {
      const h = mine(ctx);
      const accepting = ctx.body.accepting === true;
      const reason = text(ctx.body.reason).trim().slice(0, 80);
      const until = Number(ctx.body.until);
      if (!accepting && (!reason || !(until > ctx.now)))
        throw new Fail(422, 'reason_required', 'Give a reason and an end time in the future.');
      record(
        ctx,
        'accepting',
        'hospital',
        h.id,
        h.accepting ? 'taking patients' : 'stopped',
        accepting ? 'taking patients' : 'stopped',
        null,
        reason,
      );
      h.accepting = accepting;
      h.acceptingAgainAt = accepting ? null : until;
      h.stopReason = accepting ? '' : reason;
      return board(ctx, h);
    },
  ],
  ['POST', '/hospital-requests/:id/accept', (ctx) => answer(ctx, true)],
  ['POST', '/hospital-requests/:id/reject', (ctx) => answer(ctx, false)],
  [
    'POST',
    '/cases/:id/prep',
    (ctx) => {
      const h = mine(ctx);
      const c = myCase(ctx, h, ctx.params.id);
      const item = PrepItem.safeParse(ctx.body.item);
      if (!item.success) throw bad();
      setPrep(ctx.s, c, item.data, ctx.body.done === true, ctx.user!.name, ctx.now);
      return board(ctx, h);
    },
  ],
  ['PATCH', '/beds/:id', bed],
  [
    'POST',
    '/wards/:ward/confirm',
    (ctx) => {
      const h = mine(ctx);
      const ward = Ward.safeParse(ctx.params.ward);
      const check = h.checks.find((w) => w.ward === ward.data);
      if (!check) throw bad();
      check.confirmedAt = ctx.now;
      check.forced = false;
      record(ctx, 'ward_confirm', 'ward', `${h.id}-${check.ward}`, '', 'confirmed');
      return board(ctx, h);
    },
  ],
  [
    'PATCH',
    '/specialists/:speciality',
    (ctx) => {
      const h = mine(ctx);
      const spec = Speciality.safeParse(ctx.params.speciality);
      if (!spec.success) throw bad();
      const on = ctx.body.onDuty === true;
      const word = (v: boolean) => (v ? 'on duty' : 'off duty');
      if (h.specialists[spec.data] !== on) {
        record(ctx, 'doctor', 'doctor', `${h.id}-${spec.data}`, word(h.specialists[spec.data]), word(on));
        h.specialists[spec.data] = on;
        // a doctor who has left is no longer ready for anyone on the way
        if (!on)
          for (const c of ctx.s.cases.filter((x) => isOpen(x) && x.hospitalId === h.id && x.prep.doctor))
            if (needs[c.type].speciality === spec.data) {
              setPrep(ctx.s, c, 'doctor', false, ctx.user!.name, ctx.now);
              log(ctx.s, c, 'alert', ctx.user!.name, say.doctorOff(c.doctorName), ctx.now);
            }
      }
      return board(ctx, h);
    },
  ],
];
