import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { CaseType, Speciality } from '@/shared/api/contract';
import { useHospitalBoard } from '@/shared/api/hooks/use-hospital';
import { minutes } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { DeskShell } from '@/shared/ui/DeskShell';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusStrip } from '@/shared/ui/StatusStrip';
import { ui } from '@/shared/ui/strings';
import { toast } from '@/shared/ui/toast-store';
import { Arrival } from '../components/Arrival';
import { BedBoard } from '../components/BedBoard';
import { RequestPanel } from '../components/RequestPanel';
import { Staffing } from '../components/Staffing';
import { secondsToGate } from '../hooks/eta';
import { hospital as t } from '../strings';

const speciality = (type: CaseType): Speciality => (type === 'other' ? 'general' : type);

export default function HospitalHomePage() {
  const { data: board, error, refetch } = useHospitalBoard();
  const [chosen, setChosen] = useState('');
  const now = useNow(2000);
  const passed = board?.passedRequestId;
  useEffect(() => {
    if (passed) toast(t.request.passed, 6000);
  }, [passed]);

  const arrivals = board?.arrivals ?? [];
  const main = arrivals.find((c) => c.id === chosen) ?? arrivals[0];
  const later = arrivals.filter((c) => c !== main);

  return (
    <DeskShell
      flush
      title={t.title(board?.hospital.name)}
      action={
        <Link to="/hospital/history" className="inline-flex min-h-11 items-center font-semibold underline">
          {t.history}
        </Link>
      }
    >
      {error && <ErrorState message={error.message} onRetry={() => void refetch()} />}
      {!board && !error && <Skeleton lines={5} />}
      {board && (
        <div className="grid flex-1 min-[1001px]:grid-cols-[minmax(0,1.62fr)_minmax(330px,1fr)]">
          <section className="flex min-w-0 flex-col gap-6 px-5 py-6 sm:px-10">
            {board.request && <RequestPanel key={board.request.id} request={board.request} />}
            {[...new Set(arrivals.map((c) => speciality(c.type)))]
              .filter((sp) => !board.hospital.specialists[sp])
              .map((sp) => (
                <div key={sp} role="alert">
                  <StatusStrip tone="notice">{t.doctorGone(board.hospital.doctors[sp])}</StatusStrip>
                </div>
              ))}
            <h2 className="text-lg font-semibold text-soft">{t.next(board.hospital.name)}</h2>
            {main ? (
              <Arrival key={main.id} c={main} hospital={board.hospital} />
            ) : (
              <div>
                <p className="big text-[7rem] text-soft" aria-hidden>
                  –
                </p>
                <h3 className="title mt-3 text-3xl">{t.noOne}</h3>
                <p className="text-soft">{t.noOneBody}</p>
              </div>
            )}
            {later.length > 0 && (
              <div className="mt-auto">
                <h3 className="mb-1 font-semibold">{t.later}</h3>
                <ul className="m-0 list-none p-0">
                  {later.map((c) => {
                    const who = ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age);
                    return (
                      <li key={c.id} className="border-t-[1.5px] border-line">
                        <button
                          type="button"
                          aria-label={t.show(who)}
                          onClick={() => setChosen(c.id)}
                          className="grid min-h-14 w-full grid-cols-[5rem_1fr] items-center gap-4 text-left sm:grid-cols-[5rem_1fr_auto]"
                        >
                          <b className="wide text-xl">
                            {t.laterEta(minutes(secondsToGate(c, board.hospital.position, now)))}
                          </b>
                          <span className="break-words">{who}</span>
                          <span className="text-[0.9375rem] text-soft max-sm:col-start-2">
                            {c.ambulance?.number} {t.held(c.bedName)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
          <aside className="min-w-0 bg-wash px-5 py-6 sm:px-8">
            <BedBoard beds={board.beds} checks={board.checks} />
            <Staffing h={board.hospital} />
          </aside>
        </div>
      )}
    </DeskShell>
  );
}
