import { X } from 'lucide-react';
import { useEffect, useEffectEvent, type ReactNode } from 'react';
import { useCase } from '@/shared/api/hooks/use-cases';
import { useCaseOptions, useCloseCase } from '@/shared/api/hooks/use-control';
import { ambulanceShare } from '@/shared/lib/case-view';
import { secondsToGate, secondsToPatient } from '@/shared/lib/eta';
import { minutes } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';
import { IconButton } from '@/shared/ui/IconButton';
import { ReadyRace } from '@/shared/ui/ReadyRace';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { Timeline } from '@/shared/ui/Timeline';
import { toast } from '@/shared/ui/toast-store';
import { control as t } from '../strings';
import { ChangeSheet, type Change } from './ChangeSheet';

const d = t.details;
const RECEIVED_MS = 4000;
const call =
  'flex min-h-12 items-center justify-center rounded-[10px] border-[1.5px] border-field px-3 text-center font-bold';

/** Who was chosen, why in a few words, and the button that changes it. */
function Choice({ kind, name, reason, onChange }: ChoiceProps) {
  return (
    <div className="flex items-start gap-3 border-t-[1.5px] border-line py-3">
      <div className="min-w-0 flex-1 break-words">
        <span className="block text-sm text-soft">{kind}</span>
        <b className="block">{name}</b>
        {reason && <span className="block text-sm">{reason}</span>}
      </div>
      {onChange}
    </div>
  );
}
type ChoiceProps = { kind: string; name: string; reason: string; onChange: ReactNode };

type Props = { id: string; change: Change | null; onChange: (c: Change | null) => void; onClose: () => void };

export function CaseDetails({ id, change, onChange, onClose }: Props) {
  const query = useCase(id);
  const options = useCaseOptions(id);
  const close = useCloseCase();
  const now = useNow(2000);
  const c = query.data;
  const beforeArrival = c && ['new', 'finding_ambulance', 'offered', 'to_patient'].includes(c.state);
  const open = c && !['closed', 'cancelled', 'proven_fake'].includes(c.state);
  const received = c?.state === 'closed';
  const leave = useEffectEvent(onClose);
  useEffect(() => {
    if (!received) return;
    const timer = setTimeout(leave, RECEIVED_MS);
    return () => clearTimeout(timer);
  }, [received]);

  const toPatient = c && secondsToPatient(c, now);
  const gate = c?.hospital;
  const changer = (change: Change, label: string) => (
    <Button aria-label={label} onClick={() => onChange(change)}>
      {d.change}
    </Button>
  );

  return (
    <section aria-label={d.title} className="grid content-start gap-3">
      <div className="flex items-start justify-between gap-3">
        <h2 className="title text-[1.375rem] break-words">
          {c ? ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age) : d.title}
        </h2>
        <IconButton label={d.close} onClick={onClose}>
          <X size={20} aria-hidden />
        </IconButton>
      </div>
      {!c && (query.error ? <ErrorState message={query.error.message} /> : <Skeleton lines={8} />)}
      {received && (
        <p role="status" className="arrive title rounded-[10px] bg-ready p-4 text-[1.75rem] text-on">
          {d.done}
        </p>
      )}
      {c && !received && (
        <>
          <div>
            <b className="block">{ui.state[c.state]}</b>
            <span className="block text-sm break-words text-soft">
              {[c.patient.name, c.address, c.landmark].filter(Boolean).join('. ')}
            </span>
          </div>
          {gate && c.state !== 'handed_over' && (
            <p className="font-semibold">
              {ui.toGate(minutes(secondsToGate(c, gate.position, now)), `gate ${gate.gate}`)}
              {!!toPatient && (
                <span className="block text-sm font-normal">{ui.toPatient(minutes(toPatient))}</span>
              )}
            </p>
          )}
          <ReadyRace
            ambulance={{
              name: c.ambulance ? t.ambulanceName(c.ambulance.number) : d.ambulance,
              state: t.word[c.state] ?? ui.state[c.state],
              share: ambulanceShare(c, now),
            }}
            hospital={{ name: gate?.name ?? d.hospital, state: d.hospitalState(c.prep.bed, c.prep.doctor) }}
            prep={c.prep}
            gate={gate?.gate}
            live={!!open}
          />
          <div>
            <Choice
              kind={d.ambulance}
              name={c.ambulance ? `${c.ambulance.number}, ${c.ambulance.driverName}` : d.none}
              reason={c.reason.ambulance}
              onChange={beforeArrival && changer('ambulance', d.changeAmbulance)}
            />
            <Choice
              kind={d.hospital}
              name={gate ? [gate.name, c.bedName].filter(Boolean).join(', ') : d.none}
              reason={c.reason.hospital}
              onChange={open && c.state !== 'handed_over' && changer('hospital', d.changeHospital)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {c.callerPhone && (
              <a className={call} href={`tel:${c.callerPhone}`}>
                {t.callCaller}
              </a>
            )}
            {c.ambulance && (
              <a className={call} href={`tel:${c.ambulance.driverPhone}`}>
                {t.callDriver}
              </a>
            )}
          </div>
          {c.state === 'handed_over' && (
            <Button
              look="blue"
              loading={close.isPending}
              onClick={() => close.mutate({ caseId: c.id }, { onError: (e) => toast(e.message) })}
            >
              {d.received}
            </Button>
          )}
          {beforeArrival && (
            <Button look="plain" onClick={() => onChange('cancel')}>
              {d.cancel}
            </Button>
          )}
          {c.crewReport?.note && (
            <p className="text-sm break-words">
              {d.crew}: {c.crewReport.note}
            </p>
          )}
          <h3 className="font-semibold">{d.timeline}</h3>
          <Timeline items={c.events} />
        </>
      )}
      {change && options.data && c && (
        <ChangeSheet
          key={change}
          caseId={c.id}
          change={change}
          options={change === 'ambulance' ? options.data.ambulances : options.data.hospitals}
          current={change === 'ambulance' ? c.ambulanceId : c.hospitalId}
          onClose={() => onChange(null)}
        />
      )}
    </section>
  );
}
