import type { KeyboardEvent } from 'react';
import type { Case } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { useFlip } from '@/shared/lib/use-flip';
import { minutes } from '@/shared/lib/time';
import { Roll } from '@/shared/ui/Roll';
import { ui } from '@/shared/ui/strings';
import { control as t } from '../strings';

type Props = {
  cases: Case[];
  flagged: Set<string>;
  selected: string | null;
  onSelect: (id: string | null) => void;
};

const NEEDS = ['new', 'finding_ambulance', 'offered'];

/** Critical first, then whoever has waited longest. */
const byNeed = (a: Case, b: Case) => Number(b.critical) - Number(a.critical) || a.times.new! - b.times.new!;

function time(c: Case) {
  if (c.state === 'handed_over' || c.state === 'with_patient') return t.here;
  const eta = c.etaToPatient ?? c.etaToHospital;
  return eta === null ? t.now : t.eta(minutes(eta));
}

export function CaseList({ cases, flagged, selected, onSelect }: Props) {
  const sorted = [...cases].sort(byNeed);
  const list = useFlip<HTMLUListElement>(sorted.map((c) => c.id).join());
  const move = (e: KeyboardEvent<HTMLUListElement>) => {
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const rows = [...e.currentTarget.querySelectorAll('button')];
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    rows[Math.max(0, Math.min(rows.length - 1, at + step))]?.focus();
  };
  return (
    <ul ref={list} className="m-0 list-none p-0" onKeyDown={move}>
      {sorted.map((c) => (
        <li key={c.id} data-flip={c.id} className="border-t-[1.5px] border-line">
          <button
            type="button"
            data-case={c.id}
            aria-current={selected === c.id || undefined}
            onClick={() => onSelect(c.id)}
            className={cx(
              'grid min-h-16 w-full grid-cols-[0.375rem_1fr_auto] gap-x-3 py-2 pr-2 text-left',
              selected === c.id && 'bg-wash',
            )}
          >
            {/* who must act: red needs help, blue is moving, green is at the hospital */}
            <span
              className={cx(
                'row-span-2 self-stretch rounded-full',
                flagged.has(c.id) || NEEDS.includes(c.state)
                  ? 'bg-need'
                  : c.state === 'handed_over'
                    ? 'bg-ready'
                    : 'bg-move',
              )}
              aria-hidden
            />
            <span className="min-w-0">
              <b className="block leading-tight break-words">{ui.caseType[c.type]}</b>
              <span className="block text-sm break-words text-soft">{c.address.split(',')[0]}</span>
            </span>
            <span className="text-right">
              <b className="big block text-[1.75rem]">
                <Roll>{time(c)}</Roll>
              </b>
              <span className="block text-sm text-soft">{t.word[c.state]}</span>
            </span>
            <small className="col-span-2 col-start-2 text-sm font-semibold empty:hidden">
              {[flagged.has(c.id) && t.needsAction, c.critical && t.critical, !c.verified && t.unverified]
                .filter(Boolean)
                .join('. ')}
            </small>
          </button>
        </li>
      ))}
    </ul>
  );
}
