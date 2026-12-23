import { useState } from 'react';
import { ProblemKind, type CaseDetail } from '@/shared/api/contract';
import { metresBetween, NEAR_METRES } from '@/shared/lib/path';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { toast } from '@/shared/ui/toast-store';
import { Toggle } from '@/shared/ui/Toggle';
import { driver } from '../strings';

const t = driver.problem;

type Props = {
  c: CaseDetail;
  open: boolean;
  onClose: () => void;
  onSend: (kind: ProblemKind, callAttempted: boolean, callAnswered: boolean) => void;
};

export function ProblemSheet({ c, open, onClose, onSend }: Props) {
  const [called, setCalled] = useState(false);
  const [answered, setAnswered] = useState(false);
  const away = c.ambulance ? Math.round(metresBetween(c.ambulance.position, c.position)) : 0;
  const second = c.events.some((e) => e.kind === 'second');

  const blocked = (kind: ProblemKind) => {
    if (kind === 'second_ambulance' && second) return t.secondSent;
    if (kind !== 'no_patient') return undefined;
    if (c.state !== 'to_patient' && c.state !== 'with_patient') return t.kinds.no_patient.next;
    if (away > NEAR_METRES) return driver.drive.far(away);
    return called ? undefined : t.callFirst;
  };

  const send = (kind: ProblemKind) => {
    onSend(kind, called, answered);
    toast(t.sent);
    onClose();
  };

  return (
    <Sheet open={open} title={t.title} onClose={onClose}>
      <div className="grid gap-4">
        {c.callerPhone ? (
          <a
            href={`tel:${c.callerPhone}`}
            onClick={() => setCalled(true)}
            className="flex min-h-13 items-center justify-center rounded-[10px] border-[1.5px] border-field font-bold"
          >
            {driver.drive.callCaller}
          </a>
        ) : (
          <Button onClick={() => setCalled(true)} disabledReason={called ? t.noPhone : undefined}>
            {t.tried}
          </Button>
        )}
        {called && c.callerPhone && <Toggle label={t.answered} checked={answered} onChange={setAnswered} />}
        {ProblemKind.options.map((kind) => (
          <div key={kind} className="grid gap-1.5 border-t-[1.5px] border-line pt-3">
            <Button disabledReason={blocked(kind)} onClick={() => send(kind)}>
              {t.kinds[kind].name}
            </Button>
            <p className="text-sm text-soft">{t.kinds[kind].next}</p>
          </div>
        ))}
      </div>
    </Sheet>
  );
}
