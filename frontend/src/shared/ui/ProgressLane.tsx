import { cx } from '@/shared/lib/cx';
import { ui } from './strings';

/** Blue lane: help moving. Green lane: hospital ready. */
export function ProgressLane({
  name,
  state,
  value,
  tone,
}: {
  name: string;
  state: string;
  value: number;
  tone: 'move' | 'ready';
}) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="grid grid-cols-[fit-content(60%)_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 text-[0.9375rem]">
      <b className="font-semibold break-words">{name}</b>
      <span className="text-right text-soft">{state}</span>
      <div
        role="progressbar"
        aria-label={`${name}: ${ui.progress}`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={state}
        className="col-span-2 h-2.5 overflow-hidden rounded-full bg-line"
      >
        <i
          className={cx(
            'block h-full w-full origin-left rounded-full transition-transform duration-700',
            tone === 'move' ? 'bg-move' : 'bg-ready',
          )}
          style={{ transform: `scaleX(${Math.max(0.03, percent / 100)})` }}
        />
      </div>
    </div>
  );
}
