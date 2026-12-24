import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect } from 'react';
import { api } from '@/shared/api/client';
import { CaseDetail } from '@/shared/api/contract';
import { useOnline } from '@/shared/lib/use-online';
import { toast } from '@/shared/ui/toast-store';
import { driver as t } from '../strings';
import { flush, useQueue, type DriverAction, type NewAction } from './queue';

function send(a: DriverAction) {
  const { actionId, at } = a;
  const body =
    a.kind === 'status'
      ? { step: a.step, actionId, at }
      : a.kind === 'crew-report'
        ? { ...a.report, actionId, at }
        : { kind: a.problem, callAttempted: a.callAttempted, callAnswered: a.callAnswered, actionId, at };
  return api('POST', `/cases/${a.caseId}/${a.kind}`, CaseDetail, body);
}

/** Every driver action goes through the queue, so it works the same with and without signal. */
export function useActions() {
  const client = useQueryClient();
  const online = useOnline();
  const add = useQueue((s) => s.add);
  const waiting = useQueue((s) => s.items);

  const push = useCallback(async () => {
    await flush(send, toast);
    await Promise.all(
      ['driver', 'case', 'cases'].map((key) => client.invalidateQueries({ queryKey: [key] })),
    );
  }, [client]);

  useEffect(() => {
    if (!online || !waiting.length) return;
    void push();
    const id = setInterval(() => void push(), 5000);
    return () => clearInterval(id);
  }, [online, waiting.length, push]);

  const act = useCallback(
    (action: NewAction) => {
      add(action);
      if (navigator.onLine) void push();
      else toast(t.drive.queued);
    },
    [add, push],
  );

  return { act, waiting };
}

/** The case as the driver sees it, including what has not been sent yet. */
export function withWaiting(c: CaseDetail, waiting: DriverAction[]): CaseDetail {
  const next = { reached: 'with_patient', picked: 'to_hospital', arrived: 'handed_over' } as const;
  return waiting
    .filter((a) => a.caseId === c.id)
    .reduce((now, a) => {
      if (a.kind === 'crew-report') return { ...now, crewReport: a.report };
      if (a.kind !== 'status') return now;
      if (a.step === 'undo') {
        const back = { with_patient: 'to_patient', to_hospital: 'with_patient', handed_over: 'to_hospital' };
        return { ...now, state: back[now.state as keyof typeof back] as typeof now.state };
      }
      if (a.step === 'confirm_hospital')
        return { ...now, hospitalChange: now.hospitalChange && { ...now.hospitalChange, confirmed: true } };
      return { ...now, state: next[a.step] };
    }, c);
}
