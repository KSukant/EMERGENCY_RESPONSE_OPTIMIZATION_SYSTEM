/** The engine host: holds the state, saves it, ticks it and says what changed. */
import { openDB } from 'idb';
import type { LiveEvent } from '@/shared/api/contract';
import { isOpen } from './engine/core';
import { tick } from './engine/tick';
import type { DemoState } from './engine/types';
import { routes } from './handlers';
import { handle, type DemoRequest, type DemoResponse } from './handlers/router';
import { seed } from './seed/seed';

const DB = 'eros-demo';
const open = () => openDB(DB, 1, { upgrade: (db) => void db.createObjectStore('state') });

export async function createHost(speed: number, emit: (e: LiveEvent) => void, now = () => Date.now()) {
  const db = await open();
  const state: DemoState = ((await db.get('state', 'demo')) as DemoState | undefined) ?? seed(now(), speed);
  state.speed = speed;
  const save = () => db.put('state', state, 'demo');

  const announce = () => {
    for (const c of state.cases.filter(isOpen)) emit({ type: 'case.updated', caseId: c.id });
    emit({ type: 'hospital.updated' });
  };

  const step = () => {
    const t = now();
    const changed = tick(state, t);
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
