/** Failure tools behind /dev/demo. Never part of a real build. */
import { cancelCase, markFake } from '../engine/actions';
import { badgeFor } from '../engine/badge';
import { isOpen } from '../engine/core';
import { changeHospital, hospitalOf, releaseBed } from '../engine/hospital';
import { say } from '../engine/strings';
import { Fail, type DemoState } from '../engine/types';
import { seed } from '../seed/seed';
import type { Ctx, Route } from './router';

const newest = (s: DemoState) => [...s.cases].filter(isOpen).pop();

function needCase(s: DemoState) {
  const c = newest(s);
  if (!c) throw new Fail(409, 'no_case', 'Send an SOS first.');
  return c;
}

const tools: Record<string, (ctx: Ctx) => void> = {
  driver_rejects: ({ s }) => {
    s.flags.driverRejects = true;
  },
  driver_offline: ({ s, now }) => {
    if (s.flags.offlineAmbulanceId) {
      const gone = now - s.flags.offlineSince;
      for (const c of s.cases.filter((x) => isOpen(x) && x.ambulanceId === s.flags.offlineAmbulanceId)) {
        for (const leg of [c.legToPatient, c.legToHospital]) if (leg) leg.startedAt += gone;
      }
      s.flags.offlineAmbulanceId = null;
      return;
    }
    const c = needCase(s);
    const a = s.ambulances.find((x) => x.id === c.ambulanceId);
    if (!a) throw new Fail(409, 'no_ambulance', 'No ambulance is on the case yet.');
    s.flags.offlineAmbulanceId = a.id;
    s.flags.offlineSince = now;
    // older than two minutes, so the control room is warned too
    a.lastSeenAt = now - 121_000;
  },
  hospital_declines: ({ s, now }) => {
    const c = newest(s);
    const h = c && hospitalOf(s, c);
    if (c && h) changeHospital(s, c, now, say.declined(h.name));
    else s.flags.hospitalDeclines = true;
  },
  bed_lost: ({ s, now }) => {
    const c = needCase(s);
    const h = hospitalOf(s, c);
    if (h) changeHospital(s, c, now, say.bedLost(h.name));
  },
  no_ambulance: ({ s, now }) => {
    s.flags.noAmbulance = !s.flags.noAmbulance;
    // An offer already out is withdrawn so the state can be seen at once.
    for (const o of s.offers) if (s.flags.noAmbulance && o.answer === 'pending') o.expiresAt = now;
  },
  slow_network: ({ s }) => {
    s.flags.slow = !s.flags.slow;
  },
  server_error: ({ s }) => {
    s.flags.serverError = !s.flags.serverError;
  },
  all_decline: ({ s, now }) => {
    const c = needCase(s);
    releaseBed(s, c, now);
    c.excludedHospitals = s.hospitals.map((h) => h.id);
    c.hospitalState = 'released';
  },
  old_bed_check: ({ s, now }) => {
    const check = s.hospitals[0].checks[0];
    check.confirmedAt = now - 31 * 60_000;
    check.forced = true;
  },
  second_warning: ({ s }) => {
    const u = s.users.find((x) => x.id === 'u-patient')!;
    u.fakeCount = 2;
    u.badge = badgeFor(u);
  },
  mark_fake: ({ s, now }) => {
    const c = [...s.cases].reverse().find((x) => x.ownerId === 'u-patient' && x.state !== 'proven_fake');
    if (!c) throw new Fail(409, 'no_case', 'The demo patient has no case left to mark.');
    if (isOpen(c)) cancelCase(s, c, 'Marked as fake', now);
    markFake(s, c, now);
  },
  reset: ({ s, now }) => {
    Object.assign(s, seed(now, s.speed));
  },
};

export const devRoutes: Route[] = [
  ['GET', '/dev/flags', ({ s }) => s.flags],
  [
    'POST',
    '/dev/tools',
    (ctx) => {
      const tool = tools[String(ctx.body.tool)];
      if (!tool) throw new Fail(404, 'not_found', 'No such tool.');
      tool(ctx);
      return ctx.s.flags;
    },
  ],
];
