/** Actions taken by the driver, sent strictly in the order they were taken. */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CrewReport, DriverStep, ProblemKind } from '@/shared/api/contract';

export type DriverAction = { actionId: string; caseId: string; at: number } & (
  | { kind: 'status'; step: DriverStep }
  | { kind: 'crew-report'; report: CrewReport }
  | { kind: 'problem'; problem: ProblemKind; callAttempted: boolean; callAnswered?: boolean }
);

export type NewAction = DriverAction extends infer A
  ? A extends DriverAction
    ? Omit<A, 'actionId' | 'at'>
    : never
  : never;

type Queue = { items: DriverAction[]; add: (a: NewAction) => void };

export const useQueue = create<Queue>()(
  persist(
    (set) => ({
      items: [],
      add: (a) =>
        set((s) => ({
          items: [...s.items, { ...a, actionId: crypto.randomUUID(), at: Date.now() } as DriverAction],
        })),
    }),
    { name: 'eros.driver.queue', storage: createJSONStorage(() => sessionStorage) },
  ),
);

let sending: Promise<void> | null = null;

/**
 * Sends what is waiting. A network failure stops and keeps the rest; a refusal from the server
 * drops that one action and is reported, so it cannot block the others.
 */
export function flush(
  send: (a: DriverAction) => Promise<unknown>,
  refused: (message: string) => void = () => {},
) {
  sending ??= (async () => {
    for (let next = useQueue.getState().items[0]; next; next = useQueue.getState().items[0]) {
      try {
        await send(next);
      } catch (e) {
        const status = (e as { status?: number }).status;
        if (!status || status >= 500) return;
        refused((e as Error).message);
      }
      const done = next.actionId;
      useQueue.setState((s) => ({ items: s.items.filter((i) => i.actionId !== done) }));
    }
  })().finally(() => (sending = null));
  return sending;
}
