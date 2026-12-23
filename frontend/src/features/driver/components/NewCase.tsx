import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { OfferCard } from '@/shared/api/contract';
import { useOffer } from '@/shared/api/hooks/use-driver';
import { minutes, secondsLeft } from '@/shared/lib/time';
import { useAlarm } from '@/shared/lib/use-alarm';
import { useNow } from '@/shared/lib/use-now';
import { Button } from '@/shared/ui/Button';
import { CountdownRing } from '@/shared/ui/CountdownRing';
import { EmergencyFooter } from '@/shared/ui/EmergencyFooter';
import { Sheet } from '@/shared/ui/Sheet';
import { ui } from '@/shared/ui/strings';
import { toast } from '@/shared/ui/toast-store';
import { driver } from '../strings';

const t = driver.offer;

/** The full blue screen from the design: one decision, 30 seconds. */
export function NewCase({ offer }: { offer: OfferCard }) {
  const answer = useOffer();
  const left = secondsLeft(offer.expiresAt, useNow(250));
  const [why, setWhy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const alarm = useAlarm(left > 0 && !answer.isPending);
  const busy = answer.isPending || answer.isSuccess || left === 0;
  const reply = (kind: 'accept' | 'reject', reason?: string) => {
    if (busy) return;
    answer.mutate({ id: offer.id, answer: kind, reason }, { onError: (e) => toast(e.message) });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-offer px-6 pt-8 pb-6 text-offer-ink [&_:focus-visible]:outline-offer-ink">
      <div className="flex items-center justify-between">
        <p className="text-lg font-semibold">{t.kicker}</p>
        <button
          type="button"
          onClick={alarm.toggle}
          aria-label={alarm.muted ? t.unmute : t.mute}
          className="grid size-11 place-items-center rounded-full border-[1.5px] border-offer-ink"
        >
          {alarm.muted ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}
        </button>
      </div>
      <h1 ref={heading} tabIndex={-1} role="alert" className="title text-[2.5rem] leading-none outline-none">
        {ui.patientLine(ui.caseType[offer.type], offer.sex, offer.age)}
      </h1>
      <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-4.5 gap-y-1.5 text-lg">
        <dt className="opacity-85">{t.toPatient}</dt>
        <dd className="m-0 font-semibold">
          {t.distance((offer.distanceM / 1000).toFixed(1), Math.max(1, minutes(offer.etaSeconds)))}
        </dd>
        <dt className="opacity-85">{t.place}</dt>
        <dd className="m-0 font-semibold break-words">{offer.address}</dd>
        <dt className="opacity-85">{t.needs}</dt>
        <dd className="m-0 font-semibold">{t.need[offer.needs]}</dd>
        <dt className="opacity-85">{t.reporter}</dt>
        <dd className="m-0 font-semibold">
          {ui.badge[offer.reporter.badge]}, {t.trueReports(offer.reporter.trueCount)}
        </dd>
      </dl>
      <div className="m-auto py-4">
        {left > 0 ? (
          <CountdownRing left={left} total={30} label={t.seconds} />
        ) : (
          <p role="status" className="title text-2xl">
            {t.passed}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => reply('accept')}
        disabled={busy}
        className="wide h-19 rounded-[14px] bg-offer-ink text-[1.4375rem] font-extrabold text-offer-action disabled:opacity-60"
      >
        {t.accept}
      </button>
      <button
        type="button"
        onClick={() => setWhy(true)}
        disabled={busy}
        className="mt-1.5 h-13 font-semibold disabled:opacity-60"
      >
        {t.reject}
      </button>
      <EmergencyFooter className="mt-3 text-offer-ink! [&_a]:text-offer-ink!" />
      <Sheet open={why} title={t.rejectTitle} onClose={() => setWhy(false)}>
        <div className="grid gap-2">
          {t.reasons.map((reason) => (
            <Button key={reason} onClick={() => reply('reject', reason)} disabled={busy}>
              {reason}
            </Button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
