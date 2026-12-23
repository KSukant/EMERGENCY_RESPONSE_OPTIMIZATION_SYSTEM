import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { SosRequest } from '@/shared/api/contract';
import { useSendSos } from '@/shared/api/hooks/use-cases';
import { useSession } from '@/shared/api/hooks/use-session';

const HELD = 'eros.sos.held';
const WAIT_MS = 10_000;

const readHeld = () => JSON.parse(sessionStorage.getItem(HELD) ?? 'null') as SosRequest | null;

/** Sends once: one id per visit, nothing while a send is under way, and offline requests are held. */
export function useSend(build: () => Omit<SosRequest, 'clientRequestId' | 'type'> | null) {
  const navigate = useNavigate();
  const send = useSendSos();
  const role = useSession((s) => s.user?.role);
  const [requestId] = useState(() => crypto.randomUUID());
  const [held, setHeld] = useState(readHeld);
  const [deadline, setDeadline] = useState(0);
  const busy = useRef(false);

  const hold = (request: SosRequest | null) => {
    if (request) sessionStorage.setItem(HELD, JSON.stringify(request));
    else sessionStorage.removeItem(HELD);
    setHeld(request);
  };

  const deliver = (request: SosRequest) => {
    if (busy.current) return;
    busy.current = true;
    send.mutate(request, {
      onSuccess: (c) => {
        hold(null);
        navigate(`${role === 'patient' ? '/patient' : '/sos'}/case/${c.id}`, { replace: true });
      },
      onError: (e) => {
        // A request that never reached the server is kept, so it can be sent again.
        if (!e.status) hold(request);
      },
      onSettled: () => (busy.current = false),
    });
  };

  const choose = (type: SosRequest['type']) => {
    const place = build();
    if (!place) return;
    setDeadline(0);
    const request = { ...place, clientRequestId: requestId, type };
    if (navigator.onLine) deliver(request);
    else hold(request);
  };

  const latest = useRef(choose);
  useEffect(() => {
    latest.current = choose;
  });
  useEffect(() => {
    if (!deadline) return;
    const id = setTimeout(() => latest.current(undefined), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(id);
  }, [deadline]);

  return {
    choose,
    held,
    deadline,
    sending: send.isPending,
    error: send.error,
    startCountdown: useCallback(() => setDeadline(Date.now() + WAIT_MS), []),
    sendHeld: () => held && deliver(held),
    dropHeld: () => hold(null),
  };
}
