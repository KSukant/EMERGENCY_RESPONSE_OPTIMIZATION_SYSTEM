import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { CaseType, Speciality } from '@/shared/api/contract';
import { useHospitalBoard } from '@/shared/api/hooks/use-hospital';
import { minutes } from '@/shared/lib/time';
import { useFlip } from '@/shared/lib/use-flip';
import { useNow } from '@/shared/lib/use-now';
import { useTab } from '@/shared/lib/use-tab';
import { DeskShell } from '@/shared/ui/DeskShell';
import { ErrorState } from '@/shared/ui/ErrorState';
import { KeyList } from '@/shared/ui/KeyList';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusStrip } from '@/shared/ui/StatusStrip';
import { ui } from '@/shared/ui/strings';
import { toast } from '@/shared/ui/toast-store';
import { Arrival } from '../components/Arrival';
import { BedBoard } from '../components/BedBoard';
import { RequestPanel } from '../components/RequestPanel';
import { Staffing } from '../components/Staffing';
import { Standby } from '../components/Standby';
import { secondsToGate } from '@/shared/lib/eta';
import { hospital as t } from '../strings';

const speciality = (type: CaseType): Speciality => (type === 'other' ? 'general' : type);

type RowProps = { label?: string; onPick?: () => void; className: string; children: ReactNode };

/** A later arrival is a button only when choosing it changes something. */
function Row({ label, onPick, className, children }: RowProps) {
  if (!onPick) return <div className={className}>{children}</div>;
  return (
    <button type="button" aria-label={label} onClick={onPick} className={className}>
      {children}
    </button>
  );
}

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
  // while a new request waits, the patient on the way shrinks to one row, so the page need not scroll
  const shrunk = !!board?.request;
  const later = arrivals.filter((c) => shrunk || c !== main);

  const list = useFlip<HTMLElement>(arrivals.map((c) => c.id).join());
  useTab(board ? `${board.request ? '(1) ' : ''}${board.hospital.name}` : '', !!board?.request);

  return (
    <DeskShell
      flush
      tone="band-ready"
      fit="min-[1001px]:h-dvh"
      title={t.title(board?.hospital.name)}
      action={
        <>
          <KeyList keys={t.keys} />
          <Link
            to="/hospital/history"
            viewTransition
            className="inline-flex min-h-11 items-center font-semibold underline"
          >
            {t.history}
          </Link>
        </>
      }
    >
      {error && <ErrorState message={error.message} onRetry={() => void refetch()} />}
      {!board && !error && <Skeleton lines={8} />}
      {board && (
        <div className="grid min-h-0 flex-1 min-[1001px]:grid-cols-[minmax(0,1.62fr)_minmax(330px,1fr)] min-[1001px]:grid-rows-[minmax(0,1fr)]">
          <section ref={list} className="keep-height flex min-w-0 flex-col gap-4 px-5 py-4 sm:px-10 min-[1001px]:overflow-auto">
            {board.request && <RequestPanel key={board.request.id} request={board.request} />}
            {[...new Set(arrivals.map((c) => speciality(c.type)))]
              .filter((sp) => !board.hospital.specialists[sp])
              .map((sp) => (
                <div key={sp} role="alert">
                  <StatusStrip tone="notice">{t.doctorGone(board.hospital.doctors[sp])}</StatusStrip>
                </div>
              ))}
            {main && !shrunk ? (
              <div key={main.id} data-flip={main.id} className="grid gap-3">
                <h2 className="text-lg font-semibold text-soft">{t.next}</h2>
                <Arrival c={main} hospital={board.hospital} />
              </div>
            ) : (
              !shrunk && <Standby beds={board.beds} />
            )}
            {later.length > 0 && (
              <div>
                <h3 className="mb-1 font-semibold">{shrunk ? t.next : t.later}</h3>
                <ul className="m-0 list-none p-0">
                  {later.map((c) => {
                    const who = ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age);
                    return (
                      <li key={c.id} data-flip={c.id} className="border-t-[1.5px] border-line">
                        <Row
                          label={shrunk ? undefined : t.show(who)}
                          onPick={shrunk ? undefined : () => setChosen(c.id)}
                          className="grid min-h-14 w-full grid-cols-[5rem_1fr] items-center gap-4 text-left sm:grid-cols-[5rem_1fr_auto]"
                        >
                          <b className="wide text-[1.375rem]">
                            {t.laterEta(minutes(secondsToGate(c, board.hospital.position, now)))}
                          </b>
                          <span className="break-words">{who}</span>
                          <span className="text-[0.9375rem] text-soft max-sm:col-start-2">
                            {c.ambulance?.number} {t.held(c.bedName)}
                          </span>
                        </Row>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            <Staffing h={board.hospital} />
          </section>
          <aside className="min-w-0 bg-wash px-5 py-4 sm:px-7 min-[1001px]:overflow-auto">
            <BedBoard beds={board.beds} checks={board.checks} />
          </aside>
        </div>
      )}
    </DeskShell>
  );
}
