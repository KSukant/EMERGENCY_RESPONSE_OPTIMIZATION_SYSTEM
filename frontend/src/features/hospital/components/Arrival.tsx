import type { CaseDetail } from '@/shared/api/contract';
import type { Hospital } from '@/shared/api/contract';
import { useReceived } from '@/shared/api/hooks/use-hospital';
import { useNow } from '@/shared/lib/use-now';
import { minutes } from '@/shared/lib/time';
import { BigActionButton } from '@/shared/ui/BigActionButton';
import { ui } from '@/shared/ui/strings';
import { toast } from '@/shared/ui/toast-store';
import { secondsToGate } from '../hooks/eta';
import { hospital as t } from '../strings';
import { PrepTiles } from './PrepTiles';
import { RoadStrip } from './RoadStrip';

function stateLine(c: CaseDetail, gate: string) {
  const n = c.ambulance?.number ?? '';
  const lines = t.stateLine;
  if (c.state === 'to_patient') return lines.to_patient(n);
  if (c.state === 'to_hospital') return lines.to_hospital(n);
  if (c.state === 'handed_over') return lines.handed_over(n, gate);
  if (c.state === 'with_patient') return lines.with_patient;
  if (c.state === 'finding_ambulance' || c.state === 'offered') return lines[c.state];
  return lines.other;
}

/** The main case: time, who, where the ambulance is and what is ready. */
export function Arrival({ c, hospital }: { c: CaseDetail; hospital: Hospital }) {
  const now = useNow();
  const received = useReceived();
  const seconds = secondsToGate(c, hospital.position, now);
  const arrived = c.state === 'handed_over';
  const aboard = c.state === 'with_patient' || c.state === 'to_hospital' || arrived;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end gap-x-9 gap-y-3">
        <p className={arrived || !seconds ? 'big text-[5rem]' : 'big text-[clamp(7rem,14vw,12.5rem)]'}>
          {arrived || !seconds ? (
            t.here
          ) : (
            <>
              {minutes(seconds)}
              <small className="ml-2 text-[0.24em] font-bold tracking-normal">{t.min}</small>
            </>
          )}
        </p>
        <div className="min-w-0 flex-1 basis-64">
          <h3 className="title text-[2rem] leading-tight break-words sm:text-[2.5rem]">
            {ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age)}
          </h3>
          <p className="mt-1 text-lg break-words text-soft">{stateLine(c, hospital.gate)}</p>
          <p className="break-words text-soft">{c.patient.name}</p>
          <ul className="mt-3 flex list-none flex-wrap gap-2 p-0 text-[0.9375rem] font-semibold">
            {aboard && c.crewReport ? (
              (['awake', 'breathing', 'oxygen'] as const).map((key) => (
                <li
                  key={key}
                  className={
                    c.crewReport![key]
                      ? 'rounded-md bg-ink px-3 py-1.5 text-page'
                      : 'rounded-md bg-wash px-3 py-1.5 text-soft'
                  }
                >
                  {c.crewReport![key] ? t.crew[key] : t.unchecked(t.crew[key])}
                </li>
              ))
            ) : (
              <li className="rounded-md bg-wash px-3 py-1.5 text-soft">{t.crewLater}</li>
            )}
          </ul>
          {c.crewReport?.note && <p className="mt-2 break-words">{c.crewReport.note}</p>}
          {c.note && <p className="mt-2 break-words">{c.note}</p>}
        </div>
      </div>
      <RoadStrip c={c} gate={hospital.gate} />
      <PrepTiles c={c} gate={hospital.gate} />
      {arrived && (
        <BigActionButton
          loading={received.isPending}
          onClick={() =>
            received.mutate(c.id, {
              onSuccess: () => toast(t.receivedDone),
              onError: (e) => toast(e.message),
            })
          }
        >
          {t.received}
        </BigActionButton>
      )}
    </div>
  );
}
