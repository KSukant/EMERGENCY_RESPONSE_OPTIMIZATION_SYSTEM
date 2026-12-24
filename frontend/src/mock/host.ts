/** The engine host: holds the state, saves it, ticks it and says what changed. */
import { openDB } from 'idb';
import type { LiveEvent } from '@/shared/api/contract';
import { isOpen } from './engine/core';
import { tick } from './engine/tick';
import { STATE_VERSION, type DemoState } from './engine/types';
import { routes } from './handlers';
import { detailView } from './handlers/views';
import { handle, type DemoRequest, type DemoResponse } from './handlers/router';
import { seed } from './seed/seed';

const DB = 'eros-demo';
const open = () => openDB(DB, 1, { upgrade: (db) => void db.createObjectStore('state') });

export async function createHost(speed: number, emit: (e: LiveEvent) => void, now = () => Date.now()) {
  const db = await open();
  const saved = (await db.get('state', 'demo')) as DemoState | undefined;
  const state = saved?.version === STATE_VERSION ? saved : seed(now(), speed);
  state.speed = speed;
  const save = () => db.put('state', state, 'demo');

  const announce = () => {
    const t = now();
    // a case that has just ended is told once more, so its screens show the end at once
    const news = state.cases.filter((c) => isOpen(c) || t - (c.times.closed ?? c.times.cancelled ?? 0) < 5000);
    for (const c of news) emit({ type: 'case.updated', caseId: c.id, case: detailView(state, c, t) });
    emit({ type: 'hospital.updated' });
  };

  const expired = () =>
    [...state.offers, ...state.requests].filter((x) => x.answer === 'expired').map((x) => x.id);
  const told = new Set([...expired(), ...state.alerts.map((a) => a.id)]);
  /** Say once that an offer or request ran out, and that something new needs attention. */
  const notices = () => {
    for (const id of expired()) {
      if (told.has(id)) continue;
      told.add(id);
      const x = state.offers.find((o) => o.id === id) ?? state.requests.find((r) => r.id === id)!;
      emit({ type: 'offer.expired', caseId: x.caseId, ambulanceId: 'target' in x ? x.target : undefined });
    }
    for (const a of state.alerts) {
      if (told.has(a.id)) continue;
      told.add(a.id);
      emit({ type: 'alert.raised', caseId: a.caseId ?? undefined });
    }
  };

  const step = () => {
    const t = now();
    const changed = tick(state, t);
    notices();
    for (const c of state.cases.filter(isOpen)) {
      const a = state.ambulances.find((x) => x.id === c.ambulanceId);
      if (a && c.state !== 'offered')
        emit({
          type: 'ambulance.moved',
          caseId: c.id,
          ambulanceId: a.id,
          position: a.position,
          heading: a.heading,
        });
    }
    if (changed) {
      announce();
      if (state.offers.some((o) => o.answer === 'pending')) emit({ type: 'offer.created' });
      return save();
    }
  };

  return {
    state,
    step,
    async request(req: DemoRequest): Promise<DemoResponse> {
      await step();
      const res = handle(state, routes, req, now());
      notices();
      if (req.method !== 'GET') {
        await save();
        announce();
      }
      return res;
    },
    close: () => db.close(),
  };
}

export type Host = Awaited<ReturnType<typeof createHost>>;
