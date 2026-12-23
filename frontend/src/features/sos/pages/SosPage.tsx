import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { Position } from '@/shared/api/contract';
import { useSession } from '@/shared/api/hooks/use-session';
import { useMyLocation } from '@/shared/lib/location';
import { addressFor } from '@/shared/lib/places';
import { homeFor } from '@/shared/lib/routes';
import { clock, day } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { useOnline } from '@/shared/lib/use-online';
import { Button } from '@/shared/ui/Button';
import { Call108 } from '@/shared/ui/Call108';
import { PageShell } from '@/shared/ui/PageShell';
import { PlacePicker } from '../components/PlacePicker';
import { TypeChoice } from '../components/TypeChoice';
import { useSend } from '../hooks/use-send';
import { sos } from '../strings';

export default function SosPage() {
  const user = useSession((s) => s.user);
  // Until the saved login is checked we do not know who is asking, so nothing is sent yet.
  const checking = useSession((s) => s.status === 'unknown' && !s.trouble);
  const personId = (useLocation().state as { personId?: string } | null)?.personId;
  const person = user?.savedPeople.find((p) => p.id === personId);
  const online = useOnline();
  const now = useNow(30_000);
  const [pin, setPin] = useState<Position | null>(null);
  const [address, setAddress] = useState('');

  const place = (p: Position) => {
    setPin(p);
    setAddress((typed) => typed || addressFor(p));
  };
  const location = useMyLocation(place);
  const send = useSend(() => (pin ? { position: pin, address, personId } : null));
  const back = user ? homeFor[user.role] : '/';
  const lockedUntil = send.error?.code === 'locked' ? (send.error.until ?? 0) : (user?.lockedUntil ?? 0);

  if (user && user.role !== 'patient') {
    return (
      <PageShell back={back} title={sos.staffTitle}>
        <p>{sos.staffBody}</p>
        <Call108 />
        <Link to={back} className="inline-flex min-h-11 items-center underline">
          {sos.home}
        </Link>
      </PageShell>
    );
  }

  if (lockedUntil > now) {
    return (
      <PageShell back={back} title={sos.lockedTitle}>
        <Call108 />
        <p>{sos.lockedBody(`${clock(lockedUntil)}, ${day(lockedUntil)}`)}</p>
        <Link to="/patient/profile" className="inline-flex min-h-11 items-center font-semibold underline">
          {sos.appeal}
        </Link>
      </PageShell>
    );
  }

  return (
    <PageShell back={back} title={online ? sos.title : sos.offlineTitle}>
      {!online && (
        <>
          <Call108 />
          <p>{sos.offlineBody}</p>
        </>
      )}
      {send.held && (
        <div role="status" className="grid gap-3 rounded-[10px] border-[1.5px] border-ink p-4">
          <p className="font-semibold">{online ? sos.confirmHeld : sos.held}</p>
          {online && (
            <>
              <Button look="blue" loading={send.sending} onClick={send.sendHeld}>
                {sos.sendHeld}
              </Button>
              <Button onClick={send.dropHeld}>{sos.dropHeld}</Button>
            </>
          )}
        </div>
      )}
      {person && person.relation !== 'self' && <p className="font-semibold">{sos.forPerson(person.name)}</p>}
      <PlacePicker
        pin={pin}
        address={address}
        status={location.status}
        onPin={(p) => {
          setPin(p);
          setAddress(addressFor(p));
        }}
        onFound={setPin}
        onAddress={setAddress}
        onRetry={location.retry}
      />
      {send.error && (
        <div role="alert" className="grid gap-3">
          <p className="font-semibold">{send.error.message}</p>
          <Call108 />
        </div>
      )}
      <TypeChoice
        needsPin={!pin}
        disabled={!pin || !!send.held || checking}
        sending={send.sending}
        deadline={send.deadline}
        onSendNow={send.startCountdown}
        onChoose={send.choose}
      />
    </PageShell>
  );
}
