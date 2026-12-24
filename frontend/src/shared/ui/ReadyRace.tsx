import { Check } from 'lucide-react';
import { cx } from '@/shared/lib/cx';
import { ui } from './strings';

/** Share of the blue road at which the patient is picked up. Same number as `ambulanceShare`. */
const PATIENT_AT = 0.55;

type Props = {
  ambulance: { name: string; state: string; share: number };
  hospital: { name: string; state: string };
  prep: { bed: boolean; doctor: boolean; trolley: boolean };
  gate?: string;
  /** false once the case is over or cancelled: nothing moves any more */
  live?: boolean;
};

/**
 * The idea of EROS in one picture: the ambulance and the hospital work at the same time
 * and end at the same gate. Blue is help moving, green is the hospital getting ready.
 */
export function ReadyRace({ ambulance, hospital, prep, gate, live = true }: Props) {
  const share = Math.min(1, Math.max(0, ambulance.share));
  const steps = [
    { key: 'bed', done: prep.bed },
    { key: 'doctor', done: prep.doctor },
    { key: 'trolley', done: prep.trolley },
  ] as const;
  const next = live ? steps.findIndex((s) => !s.done) : -1;
  const ready = prep.bed && prep.doctor;
  const pickedUp = share >= PATIENT_AT;

  return (
    <div className="race" data-ready={ready || undefined}>
      <div className="race-row">
        <p className="race-head">
          <b>{ambulance.name}</b>
          <span>{ambulance.state}</span>
        </p>
        <div
          className="race-road"
          role="progressbar"
          aria-label={`${ambulance.name}: ${ui.progress}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(share * 100)}
          aria-valuetext={ambulance.state}
        >
          <i className="race-done" style={{ transform: `scaleX(${share})` }} />
          <i className={cx('race-patient', pickedUp && 'is-in')} style={{ left: `${PATIENT_AT * 100}%` }} />
          <div className="race-van" style={{ transform: `translateX(${share * 100}%)` }}>
            <svg viewBox="0 0 48 26" width="40" height="22" aria-hidden="true">
              <rect x="1" y="1" width="46" height="24" rx="7" className="van-edge" />
              <rect x="3" y="3" width="42" height="20" rx="5.5" className="van-body" />
              <rect x="34" y="5" width="6" height="16" rx="2" className="van-glass" />
              <path d="M13 13h10M18 8v10" className="van-cross" />
            </svg>
          </div>
        </div>
      </div>
      <div className="race-row">
        <p className="race-head">
          <b>{hospital.name}</b>
          <span className={ready ? 'text-ready!' : undefined}>{hospital.state}</span>
        </p>
        <ol className="race-steps">
          {steps.map((s, i) => (
            <li key={s.key} className={cx(s.done && 'is-done', i === next && 'is-next')}>
              <span className="race-dot">{s.done && <Check size={14} strokeWidth={3.5} aria-hidden />}</span>
              {ui.race[s.key]}
              <span className="sr-only">{s.done ? ui.race.done : ui.race.waiting}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="race-gate">
        <i aria-hidden />
        <span>{ui.race.gate}</span>
        <b>{gate ?? '–'}</b>
      </div>
    </div>
  );
}
