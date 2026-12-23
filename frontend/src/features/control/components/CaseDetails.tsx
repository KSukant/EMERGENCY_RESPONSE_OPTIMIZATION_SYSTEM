import { X } from 'lucide-react';
import { useState } from 'react';
import { useCase } from '@/shared/api/hooks/use-cases';
import { useCaseOptions, useCloseCase } from '@/shared/api/hooks/use-control';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';
import { IconButton } from '@/shared/ui/IconButton';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { Timeline } from '@/shared/ui/Timeline';
import { toast } from '@/shared/ui/toast-store';
import { control as t } from '../strings';
import { ChangeSheet, type Change } from './ChangeSheet';
import { Options } from './Options';

const d = t.details;
const call =
  'flex min-h-12 items-center justify-center rounded-[10px] border-[1.5px] border-field px-3 text-center font-bold';

type Props = { id: string; change: Change | null; onChange: (c: Change | null) => void; onClose: () => void };

export function CaseDetails({ id, change, onChange, onClose }: Props) {
  const query = useCase(id);
  const options = useCaseOptions(id);
  const close = useCloseCase();
  const [why, setWhy] = useState<'ambulance' | 'hospital' | null>(null);
  const c = query.data;
  const beforeArrival = c && ['new', 'finding_ambulance', 'offered', 'to_patient'].includes(c.state);
  const open = c && !['closed', 'cancelled', 'proven_fake'].includes(c.state);

  return (
    <section aria-label={d.title} className="grid content-start gap-3">
      <div className="flex items-start justify-between gap-3">
        <h2 className="title text-xl break-words">
          {c ? ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age) : d.title}
        </h2>
        <IconButton label={d.close} onClick={onClose}>
          <X size={20} aria-hidden />
        </IconButton>
      </div>
      {!c && (query.error ? <ErrorState message={query.error.message} /> : <Skeleton />)}
      {c && (
        <>
          <p className="font-semibold">
            {ui.state[c.state]}
            <span className="block text-sm font-normal break-words text-soft">{c.patient.name}</span>
          </p>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            <dt className="text-soft">{d.place}</dt>
            <dd className="m-0 break-words">{[c.address, c.landmark].filter(Boolean).join('. ')}</dd>
            <dt className="text-soft">{d.ambulance}</dt>
            <dd className="m-0 break-words">
              {c.ambulance ? `${c.ambulance.number}, ${c.ambulance.driverName}` : d.none}
            </dd>
            <dt className="text-soft">{d.hospital}</dt>
            <dd className="m-0 break-words">
              {c.hospital ? [c.hospital.name, c.bedName].filter(Boolean).join(', ') : d.none}
            </dd>
          </dl>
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
          {(['ambulance', 'hospital'] as const).map((kind) => (
            <div key={kind}>
              <Button
                look="plain"
                className="w-full"
                aria-expanded={why === kind}
                onClick={() => setWhy(why === kind ? null : kind)}
              >
                {kind === 'ambulance' ? d.whyAmbulance : d.whyHospital}
              </Button>
              {why === kind && (
                <>
                  <p className="my-2 text-sm">{c.reason[kind]}</p>
                  {options.data ? (
                    <Options
                      options={kind === 'ambulance' ? options.data.ambulances : options.data.hospitals}
                      chosen={kind === 'ambulance' ? c.ambulanceId : c.hospitalId}
                    />
                  ) : (
                    <Skeleton />
                  )}
                </>
              )}
            </div>
          ))}
          {open && (
            <div className="grid gap-2">
              {beforeArrival && <Button onClick={() => onChange('ambulance')}>{d.changeAmbulance}</Button>}
              {c.state !== 'handed_over' && (
                <Button onClick={() => onChange('hospital')}>{d.changeHospital}</Button>
              )}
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
            </div>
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
