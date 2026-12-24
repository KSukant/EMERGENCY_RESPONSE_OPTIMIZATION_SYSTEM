import type { CaseDetail } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { legProgress } from '@/shared/lib/path';
import { useNow } from '@/shared/lib/use-now';
import { AmbulanceIcon } from '@/shared/ui/icons';
import { hospital as t } from '../strings';

const PATIENT = 46;

/** Base, patient, gate: the ambulance moves along it in real time. */
export function RoadStrip({ c, gate }: { c: CaseDetail; gate: string }) {
  const now = useNow(500);
  const at =
    c.state === 'to_patient' && c.legToPatient
      ? legProgress(c.legToPatient, now) * PATIENT
      : c.state === 'with_patient'
        ? PATIENT
        : c.state === 'to_hospital' && c.legToHospital
          ? PATIENT + legProgress(c.legToHospital, now) * (100 - PATIENT)
          : c.state === 'handed_over'
            ? 100
            : 0;
  return (
    <div role="img" aria-label={t.road.label(Math.round(at))} className="relative mx-7 h-20">
      <div className="absolute inset-x-0 top-13 h-5 rounded-full bg-wash" />
      <div className="absolute top-[3.7rem] left-0 h-1.5 rounded-full bg-move" style={{ width: `${at}%` }} />
      {at < PATIENT && (
        <span
          className="absolute top-13 size-5 -translate-x-1/2 rounded-full border-4 border-page bg-need"
          style={{ left: `${PATIENT}%` }}
        />
      )}
      <span className="absolute top-2 left-0 -translate-x-1/2 text-sm font-semibold text-soft">
        {t.road.base}
      </span>
      <span
        className="absolute top-2 -translate-x-1/2 text-sm font-semibold text-soft"
        style={{ left: `${PATIENT}%` }}
      >
        {t.road.patient}
      </span>
      <span
        className={cx(
          'absolute top-1 right-0 translate-x-1/2 rounded-[10px] px-2 py-1 text-sm font-semibold whitespace-nowrap transition-colors duration-500',
          c.prep.bed && c.prep.doctor && c.prep.trolley ? 'bg-ready text-on' : 'text-soft',
        )}
      >
        {t.road.gate(gate)}
      </span>
      <span
        className="absolute top-[2.6rem] grid size-11 -translate-x-1/2 place-items-center rounded-[10px] bg-move text-on transition-[left] duration-500 ease-linear [&_svg]:size-8"
        style={{ left: `${at}%` }}
      >
        <AmbulanceIcon />
      </span>
    </div>
  );
}
