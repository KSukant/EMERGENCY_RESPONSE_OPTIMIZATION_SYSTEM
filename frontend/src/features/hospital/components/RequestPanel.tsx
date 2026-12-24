import { Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { RejectReason, type RequestCard } from '@/shared/api/contract-desk';
import { useAnswerRequest } from '@/shared/api/hooks/use-hospital';
import { minutes, secondsLeft } from '@/shared/lib/time';
import { useAlarm } from '@/shared/lib/use-alarm';
import { useKeys } from '@/shared/lib/use-keys';
import { useNow } from '@/shared/lib/use-now';
import { Button } from '@/shared/ui/Button';
import { IconButton } from '@/shared/ui/IconButton';
import { Sheet } from '@/shared/ui/Sheet';
import { ui } from '@/shared/ui/strings';
import { toast } from '@/shared/ui/toast-store';
import { hospital as t } from '../strings';

/** One question with a 30 second limit. */
export function RequestPanel({ request }: { request: RequestCard }) {
  const answer = useAnswerRequest();
  const left = secondsLeft(request.expiresAt, useNow(250));
  const alarm = useAlarm(left > 0 && !answer.isPending);
  const [why, setWhy] = useState(false);
  const reply = (kind: 'accept' | 'reject', reason?: RejectReason) => {
    setWhy(false);
    answer.mutate({ id: request.id, answer: kind, reason }, { onError: (e) => toast(e.message) });
  };
  const busy = answer.isPending || left === 0;
  useKeys({ a: () => !busy && reply('accept'), d: () => !busy && setWhy(true) });
  const toPatient = request.toPatientSeconds;

  return (
    <section
      aria-label={t.request.title}
      className="arrive relative grid gap-3 overflow-hidden rounded-[14px] bg-offer p-5 text-offer-ink [&_:focus-visible]:outline-offer-ink"
    >
      <span className="absolute inset-x-0 top-0 h-1.5 bg-offer-action" aria-hidden>
        <span
          className="block h-full origin-left bg-offer-ink transition-transform duration-300 ease-linear"
          style={{ transform: `scaleX(${left / 30})` }}
        />
      </span>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p role="alert" className="font-semibold">
            {t.request.title}
          </p>
          <p className="title text-[1.75rem] leading-tight break-words">
            {ui.patientLine(ui.caseType[request.type], request.sex, request.age)}
          </p>
          <p className="text-lg font-semibold">
            {t.request.toGate(Math.max(1, minutes(request.etaSeconds)))}
          </p>
          <p className="break-words">
            {toPatient !== null && `${ui.toPatient(Math.max(1, minutes(toPatient)))}. `}
            {request.address}
          </p>
        </div>
        <div className="grid justify-items-end gap-2">
          <IconButton
            label={alarm.muted ? t.request.unmute : t.request.mute}
            onClick={alarm.toggle}
            className="border-offer-ink! bg-transparent! text-offer-ink!"
          >
            {alarm.muted ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}
          </IconButton>
          <p role="timer" aria-label={t.request.seconds} className="big text-[1.75rem]">
            {t.request.left(left)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => reply('accept')}
          className="wide min-h-16 flex-1 basis-72 rounded-[10px] bg-offer-ink px-4 py-2 text-lg font-extrabold text-offer-action disabled:opacity-60"
        >
          {t.request.accept(request.bed, request.doctor)}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setWhy(true)}
          className="min-h-11 px-3 font-semibold underline underline-offset-4 disabled:opacity-60"
        >
          {t.request.decline}
        </button>
      </div>
      <Sheet open={why} title={t.request.why} onClose={() => setWhy(false)}>
        <div className="grid gap-2">
          {RejectReason.options.map((reason) => (
            <Button key={reason} onClick={() => reply('reject', reason)}>
              {t.request.reasons[reason]}
            </Button>
          ))}
        </div>
      </Sheet>
    </section>
  );
}
