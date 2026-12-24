import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { create } from 'zustand';
import { subscribe } from '../client';
import type { Position } from '../contract';

type Fix = { position: Position; heading: number };
/** Latest ambulance positions. Maps read this directly, so React does not re-render for movement. */
export const usePositions = create<Record<string, Fix>>(() => ({}));

/** The last offer or request that ran out, and the last alert raised. */
export const useNotices = create<{
  expired: { ambulanceId?: string; caseId?: string } | null;
  alerts: number;
}>(() => ({ expired: null, alerts: 0 }));

export function useLiveEvents() {
  const client = useQueryClient();
  useEffect(() => {
    const stale = (...key: string[]) => void client.invalidateQueries({ queryKey: key });
    return subscribe((e) => {
      if (e.type === 'ambulance.moved') {
        if (e.ambulanceId && e.position)
          usePositions.setState({ [e.ambulanceId]: { position: e.position, heading: e.heading ?? 0 } });
        return;
      }
      if (e.type === 'offer.expired')
        useNotices.setState({ expired: { ambulanceId: e.ambulanceId, caseId: e.caseId } });
      if (e.type === 'alert.raised') useNotices.setState((s) => ({ alerts: s.alerts + 1 }));
      if (e.type === 'case.updated') {
        // shown from the event at once, then fetched again behind the screen
        if (e.case) client.setQueryData(['case', e.caseId], (old: unknown) => old && e.case);
        stale('case', e.caseId!);
        stale('cases');
      }
      if (e.type === 'hospital.updated') stale('hospitals');
      stale('hospital-board');
      stale('control');
      stale('driver');
    });
  }, [client]);
}
