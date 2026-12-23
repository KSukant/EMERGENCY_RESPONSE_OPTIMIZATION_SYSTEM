import { Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { RejectReason, type RequestCard } from '@/shared/api/contract-desk';
import { useAnswerRequest } from '@/shared/api/hooks/use-hospital';
import { minutes, secondsLeft } from '@/shared/lib/time';
import { useAlarm } from '@/shared/lib/use-alarm';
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

  return (
    <section
      aria-label={t.request.title}
      className="grid gap-3 rounded-[14px] bg-offer p-5 text-offer-ink [&_:focus-visible]:outline-offer-ink"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p role="alert" className="font-semibold">
            {t.request.title}
          </p>
          <p className="title text-3xl leading-tight break-words">
            {ui.patientLine(ui.caseType[request.type], request.sex, request.age)}
          </p>
          <p className="break-words">
            {t.request.away(Math.max(1, minutes(request.etaSeconds)))}. {request.address}
          </p>
        </div>
        <IconButton
          label={alarm.muted ? t.request.unmute : t.request.mute}
          onClick={alarm.toggle}
          className="border-offer-ink! bg-transparent! text-offer-ink!"
        >
          {alarm.muted ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}
        </IconButton>
      </div>
      <p role="timer" aria-label={t.request.seconds} className="wide text-2xl font-bold">
        {t.request.left(left)}
      </p>
      <span className="block h-2 overflow-hidden rounded-full bg-offer-action" aria-hidden>
        <span
          className="block h-full bg-offer-ink transition-[width] duration-300 ease-linear"
          style={{ width: `${(left / 30) * 100}%` }}
        />
      </span>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => reply('accept')}
          className="wide h-15 flex-1 basis-48 rounded-[12px] bg-offer-ink text-xl font-extrabold text-offer-action disabled:opacity-60"
        >
          {t.request.accept}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => setWhy(true)}
          className="h-15 basis-40 rounded-[12px] border-[1.5px] border-offer-ink font-bold disabled:opacity-60"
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
