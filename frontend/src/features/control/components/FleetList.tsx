import type { ControlBoard } from '@/shared/api/contract-desk';
import { cx } from '@/shared/lib/cx';
import { addressFor } from '@/shared/lib/places';
import { control as t } from '../strings';

type Props = { board: ControlBoard; onPick: (id: string) => void };

/** With no open case: who can be sent, free ones first. */
export function FleetList({ board, onPick }: Props) {
  const rank = (a: ControlBoard['ambulances'][number]) => (a.caseId ? 1 : a.onDuty ? 0 : 2);
  return (
    <ul className="m-0 list-none p-0">
      {[...board.ambulances]
        .sort((a, b) => rank(a) - rank(b) || a.number.localeCompare(b.number))
        .map((a) => (
          <li key={a.id} className="border-t-[1.5px] border-line">
            <button
              type="button"
              onClick={() => onPick(a.id)}
              className="grid min-h-16 w-full grid-cols-[3rem_1fr] items-center gap-x-3 py-2 text-left transition-transform active:scale-[.99]"
            >
              <b className="wide text-[1.75rem]">{a.number}</b>
              <span className="leading-snug">
                <b className={cx('block', !a.onDuty && 'text-soft')}>{t.fleet[rank(a)]}</b>
                <span className="block text-soft">
                  {a.driverName}, {addressFor(a.position)}
                </span>
              </span>
            </button>
          </li>
        ))}
    </ul>
  );
}
