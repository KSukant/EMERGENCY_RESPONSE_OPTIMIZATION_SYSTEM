import { Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { OfferCard, Position } from '@/shared/api/contract';
import { useOffer } from '@/shared/api/hooks/use-driver';
import { minutes, secondsLeft } from '@/shared/lib/time';
import { roadRoute } from '@/shared/lib/roads';
import { useAlarm } from '@/shared/lib/use-alarm';
import { useMedia } from '@/shared/lib/use-media';
import { useNow } from '@/shared/lib/use-now';
import { MapView } from '@/shared/map/MapView';
import { Button } from '@/shared/ui/Button';
import { CountdownRing } from '@/shared/ui/CountdownRing';
import { EmergencyFooter } from '@/shared/ui/EmergencyFooter';
import { Sheet } from '@/shared/ui/Sheet';
import { ui } from '@/shared/ui/strings';
import { toast } from '@/shared/ui/toast-store';
import { driver } from '../strings';

const t = driver.offer;

/** The full blue screen from the design: one decision, 30 seconds. */
export function NewCase({ offer, from }: { offer: OfferCard; from: Position }) {
  const wide = useMedia('(min-width: 900px)');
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

  const km = (offer.distanceM / 1000).toFixed(1);
  const mins = Math.max(1, minutes(offer.etaSeconds));
  const who = ui.patientLine(ui.caseType[offer.type], offer.sex, offer.age);
  const road = wide ? roadRoute(from, offer.position) : [];
  const passed = (
    <p role="status" className="title text-[1.375rem]">
      {t.passed}
    </p>
  );
  const facts = (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-lg">
      {!wide && (
        <>
          <dt className="opacity-85">{t.toPatient}</dt>
          <dd className="m-0 font-semibold">{t.distance(km, mins)}</dd>
          <dt className="opacity-85">{t.place}</dt>
          <dd className="m-0 font-semibold break-words">{offer.address}</dd>
        </>
      )}
      <dt className="opacity-85">{t.needs}</dt>
      <dd className="m-0 font-semibold">{t.need[offer.needs]}</dd>
      <dt className="opacity-85">{t.reporter}</dt>
      <dd className="m-0 font-semibold">
        {ui.badge[offer.reporter.badge]}, {t.trueReports(offer.reporter.trueCount)}
      </dd>
    </dl>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-offer text-offer-ink [&_:focus-visible]:outline-offer-ink min-[900px]:h-dvh">
      {/* the countdown is the top edge: it runs out to the left */}
      <span
        className="hidden h-3 origin-left bg-offer-ink transition-transform duration-300 ease-linear min-[900px]:block"
        style={{ transform: `scaleX(${Math.max(0, left) / 30})` }}
        aria-hidden
      />
      <div className="flex items-center gap-4 px-5 pt-5 min-[900px]:px-12">
        <p className="text-lg font-semibold">{t.kicker}</p>
        {wide && left > 0 && (
          <p role="timer" aria-label={t.seconds} className="text-lg">
            {t.secondsLeft(left)}
          </p>
        )}
        <button
          type="button"
          onClick={alarm.toggle}
          aria-label={alarm.muted ? t.unmute : t.mute}
          className="ml-auto grid size-11 place-items-center rounded-full border-[1.5px] border-offer-ink"
        >
          {alarm.muted ? <VolumeX size={20} aria-hidden /> : <Volume2 size={20} aria-hidden />}
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 px-5 min-[900px]:flex-row min-[900px]:gap-10 min-[900px]:px-12 min-[900px]:py-4">
        <div className="flex min-h-0 flex-1 flex-col gap-5 min-[900px]:gap-3 min-[900px]:overflow-auto">
          <h1
            ref={heading}
            tabIndex={-1}
            role="alert"
            className="title text-[2.5rem] leading-none outline-none min-[900px]:text-[3.5rem]"
          >
            {who}
          </h1>
          {wide && (
            <>
              <p className="text-[1.75rem] leading-tight font-semibold break-words">{offer.address}</p>
              <p className="big my-auto text-[min(14rem,30vh)]">
                {mins}
                <small className="ml-3 text-[2rem] font-bold tracking-normal">{t.minutesAway(km)}</small>
              </p>
              {left === 0 && passed}
            </>
          )}
          {facts}
          {!wide && <div className="m-auto py-4">{left > 0 ? <CountdownRing left={left} total={30} label={t.seconds} /> : passed}</div>}
        </div>
        {wide && (
          <MapView
            className="relative min-h-0 flex-1 overflow-hidden rounded-[14px]"
            label={driver.mapLabel}
            facts={[offer.address]}
            camera={{ fit: road, zoom: 13, pad: { top: 60, bottom: 40 } }}
            scene={{ roads: [road], pin: offer.position }}
            still
          />
        )}
      </div>
      <div className="grid gap-2 px-5 pt-2 pb-3 min-[900px]:grid-cols-[2fr_1fr] min-[900px]:gap-4 min-[900px]:px-12">
        <button
          type="button"
          onClick={() => reply('accept')}
          disabled={busy}
          className="wide h-19 rounded-[14px] bg-offer-ink text-[1.375rem] font-extrabold text-offer-action transition-transform enabled:active:scale-[.985] disabled:opacity-60"
        >
          {t.accept}
        </button>
        <button
          type="button"
          onClick={() => setWhy(true)}
          disabled={busy}
          className="h-13 rounded-[14px] font-semibold transition-transform enabled:active:scale-[.985] disabled:opacity-60 min-[900px]:h-19 min-[900px]:border-[1.5px] min-[900px]:border-offer-ink"
        >
          {t.reject}
        </button>
        <EmergencyFooter className="text-offer-ink! min-[900px]:col-span-2 [&_a]:text-offer-ink!" />
      </div>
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
