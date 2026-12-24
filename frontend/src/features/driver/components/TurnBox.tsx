import type { Leg } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { legProgress, nextTurn, pathOf } from '@/shared/lib/path';
import { Roll } from '@/shared/ui/Roll';
import { driver } from '../strings';

const arrows = {
  left: 'M29 33V17H8M17 7L7 17l10 10',
  right: 'M9 33V17h21M21 7l10 10-10 10',
  ahead: 'M19 33V7M9 17L19 7l10 10',
};

type Props = { leg: Leg; now: number; ahead: string; inPanel: boolean };

export function TurnBox({ leg, now, ahead, inPanel }: Props) {
  const path = pathOf(leg.points);
  const turn = nextTurn(path, legProgress(leg, now) * path.total);
  const metres = Math.max(20, Math.round(turn.metres / 20) * 20);
  return (
    <div
      className={cx(
        'flex min-h-18.5 items-center gap-4 rounded-[14px] bg-turn px-4 py-3 text-turn-ink',
        !inPanel && 'absolute top-3.5 right-16 left-3.5',
      )}
    >
      <svg
        key={turn.side}
        className="roll"
        width="38"
        height="38"
        viewBox="0 0 38 38"
        fill="none"
        stroke="currentColor"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={arrows[turn.side]} />
      </svg>
      <span>
        <b className="wide block text-[1.75rem] leading-tight">
          {metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${metres} m`}
        </b>
        <span className="block text-base">
          <Roll>{turn.side === 'ahead' ? ahead : driver.turn[turn.side]}</Roll>
        </span>
      </span>
    </div>
  );
}
