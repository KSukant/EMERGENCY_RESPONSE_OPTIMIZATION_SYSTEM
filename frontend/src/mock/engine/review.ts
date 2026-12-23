/** "No patient found" reports: proof, an admin's decision, and the appeal. */
import { markFake } from './actions';
import { audit } from './audit';
import { badgeFor } from './badge';
import { nextId, setState } from './core';
import { Fail, type CaseRec, type DemoState, type UserRec } from './types';

/** A report is a proven fake only when every one of these holds. */
export const isProvenFake = (proof: {
  gpsReached: boolean;
  noPatient: boolean;
  callerAnswered: boolean;
  adminConfirms: boolean;
}) => proof.gpsReached && proof.noPatient && !proof.callerAnswered && proof.adminConfirms;

export function openReview(
  s: DemoState,
  c: CaseRec,
  from: { gpsOk: boolean; callAttempted: boolean; callAnswered: boolean; driverNote: string },
) {
  const review = {
    id: nextId(s, 'f'),
    caseId: c.id,
    ...from,
    decision: null,
    decidedBy: null,
    note: '',
    appealText: '',
    appealDecision: null,
  };
  s.reviews.push(review);
  return review;
}

const found = (s: DemoState, id: string) => {
  const review = s.reviews.find((r) => r.id === id);
  const c = s.cases.find((x) => x.id === review?.caseId);
  if (!review || !c) throw new Fail(404, 'not_found', 'That report does not exist.');
  return { review, c };
};

export function decide(s: DemoState, id: string, fake: boolean, note: string, admin: UserRec, now: number) {
  const { review, c } = found(s, id);
  if (review.decision) throw new Fail(409, 'decided', 'This report has already been decided.');
  if (note.trim().length < 3) throw new Fail(422, 'note_required', 'Write a short note for the decision.');
  if (fake) {
    const proven = isProvenFake({
      gpsReached: review.gpsOk,
      noPatient: true,
      callerAnswered: review.callAnswered,
      adminConfirms: true,
    });
    if (!proven || !review.callAttempted)
      throw new Fail(409, 'not_proven', 'The proof does not allow this to be called fake.');
    markFake(s, c, now);
  }
  review.decision = fake ? 'fake' : 'not_fake';
  review.decidedBy = admin.name;
  review.note = note.trim();
  audit(s, now, {
    by: admin.name,
    action: 'fake_decision',
    entity: 'report',
    entityId: review.id,
    caseId: c.id,
    before: 'waiting',
    after: review.decision,
    reason: review.note,
  });
}

export function appeal(s: DemoState, caseId: string, user: UserRec, text: string) {
  const report = user.fakeReports.find((r) => r.caseId === caseId);
  if (!report) throw new Fail(404, 'not_found', 'There is no fake mark to appeal.');
  if (report.appealed) throw new Fail(409, 'appealed', 'You have already appealed this mark.');
  if (text.trim().length < 5) throw new Fail(422, 'text_required', 'Say in a few words why this is wrong.');
  const c = s.cases.find((x) => x.id === caseId)!;
  const review =
    s.reviews.find((r) => r.caseId === caseId) ??
    openReview(s, c, { gpsOk: true, callAttempted: true, callAnswered: false, driverNote: '' });
  review.decision ??= 'fake';
  review.appealText = text.trim().slice(0, 400);
  review.appealDecision = 'pending';
  report.appealed = true;
}

export function decideAppeal(
  s: DemoState,
  id: string,
  remove: boolean,
  note: string,
  admin: UserRec,
  now: number,
) {
  const { review, c } = found(s, id);
  if (review.appealDecision !== 'pending') throw new Fail(409, 'decided', 'There is no open appeal here.');
  if (note.trim().length < 3) throw new Fail(422, 'note_required', 'Write a short note for the decision.');
  const owner = s.users.find((u) => u.id === c.ownerId);
  const report = owner?.fakeReports.find((r) => r.caseId === c.id);
  review.appealDecision = remove ? 'removed' : 'kept';
  review.note = note.trim();
  if (owner && report) {
    report.result = review.appealDecision;
    if (remove) {
      owner.fakeCount = Math.max(0, owner.fakeCount - 1);
      if (owner.fakeCount < 3) owner.lockedUntil = null;
      owner.badge = badgeFor(owner);
      setState(c, 'cancelled', now);
    }
  }
  audit(s, now, {
    by: admin.name,
    action: 'appeal_decision',
    entity: 'report',
    entityId: review.id,
    caseId: c.id,
    before: 'appealed',
    after: review.appealDecision,
    reason: review.note,
  });
}
