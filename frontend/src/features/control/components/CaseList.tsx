import type { KeyboardEvent } from 'react';
import type { Case } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { minutes } from '@/shared/lib/time';
import { ui } from '@/shared/ui/strings';
import { control as t } from '../strings';

type Props = {
  cases: Case[];
  numbers: Map<string, string>;
  flagged: Set<string>;
  selected: string | null;
  onSelect: (id: string | null) => void;
};

const WAITING = ['new', 'finding_ambulance', 'offered', 'to_patient'];

/** Needs action first, then critical, then whoever has waited longest. */
export const byNeed = (flagged: Set<string>) => (a: Case, b: Case) =>
  Number(flagged.has(b.id)) - Number(flagged.has(a.id)) ||
  Number(b.critical) - Number(a.critical) ||
  a.times.new! - b.times.new!;

function time(c: Case) {
  if (c.state === 'handed_over' || c.state === 'with_patient') return t.here;
  const eta = c.etaToPatient ?? c.etaToHospital;
  return eta === null ? t.now : t.eta(minutes(eta));
}

export function CaseList({ cases, numbers, flagged, selected, onSelect }: Props) {
  const move = (e: KeyboardEvent<HTMLUListElement>) => {
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (e.key === 'Escape') onSelect(null);
    if (!step) return;
    e.preventDefault();
    const rows = [...e.currentTarget.querySelectorAll('button')];
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    rows[Math.max(0, Math.min(rows.length - 1, at + step))]?.focus();
  };
  return (
    <ul className="m-0 list-none p-0" onKeyDown={move}>
      {[...cases].sort(byNeed(flagged)).map((c) => (
        <li key={c.id} className="border-t-[1.5px] border-line">
          <button
            type="button"
            data-case={c.id}
            aria-current={selected === c.id || undefined}
            onClick={() => onSelect(c.id)}
            className={cx(
              'grid min-h-14 w-full grid-cols-[0.75rem_1fr_auto] items-center gap-x-3 gap-y-0.5 px-1 py-2.5 text-left',
              selected === c.id && 'bg-wash',
            )}
          >
            <span
              className={cx(
                'size-3 rounded-full',
                flagged.has(c.id) || WAITING.slice(0, 3).includes(c.state)
                  ? 'bg-need'
                  : c.state === 'handed_over'
                    ? 'bg-ready'
                    : 'bg-move',
              )}
              aria-hidden
            />
            <b className="leading-tight font-semibold break-words">
              {ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age)}
            </b>
            <em className="wide text-[1.0625rem] font-bold not-italic">{time(c)}</em>
            <small className="col-span-2 col-start-2 text-sm break-words text-soft">
              {[
                flagged.has(c.id) && t.needsAction,
                c.critical && t.critical,
                !c.verified && t.unverified,
                t.line(ui.state[c.state], numbers.get(c.ambulanceId ?? '')),
              ]
                .filter(Boolean)
                .join('. ')}
            </small>
          </button>
        </li>
      ))}
    </ul>
  );
}
