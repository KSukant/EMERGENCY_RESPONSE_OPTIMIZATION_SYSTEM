import type { Compare, Pairing } from '@/shared/api/contract-desk';
import { cx } from '@/shared/lib/cx';
import { Button } from '@/shared/ui/Button';
import { control } from '../strings';

const t = control.compare;
export type Way = 'nearest' | 'eros';
type Props = {
  data: Compare | undefined;
  way: Way;
  onWay: (w: Way) => void;
  example: boolean;
  onExample: (on: boolean) => void;
};

const longest = (pairs: Pairing[]) => Math.max(0, ...pairs.map((p) => p.minutes ?? 0));

/** The same people, decided two ways. */
export function ComparePanel({ data, way, onWay, example, onExample }: Props) {
  const enough = data && data.patients.length >= 2 && data.example === example;
  const pairs = data?.[way] ?? [];
  const scale = data ? Math.max(1, longest(data.nearest), longest(data.eros)) : 1;

  return (
    <section aria-label={t.group} className="flex flex-wrap items-center gap-x-5 gap-y-3">
      {enough && (
        <>
          <div
            role="group"
            aria-label={t.group}
            className="grid overflow-hidden rounded-[10px] border-[1.5px] border-field"
          >
            {(['nearest', 'eros'] as const).map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={way === w}
                onClick={() => onWay(w)}
                className={cx('min-h-11 px-4 text-left font-bold', way === w && 'bg-ink text-page')}
              >
                {w === 'nearest' ? t.nearest : t.eros}
              </button>
            ))}
          </div>
          <div className="grid flex-1 basis-64 gap-2 text-[0.9375rem]">
            <b>{example ? t.example : t.title(data.patients.length)}</b>
            {data.patients.map((p) => {
              const pair = pairs.find((x) => x.patientId === p.id);
              const van = data.ambulances.find((a) => a.id === pair?.ambulanceId);
              const min = pair?.minutes ?? null;
              return (
                <div key={p.id} className="grid grid-cols-[7rem_1fr_4.5rem] items-center gap-2.5">
                  <span className="truncate" title={van && t.ambulance(van.label)}>
                    {p.label}
                  </span>
                  <span aria-hidden>
                    <span
                      className={cx(
                        'block h-4 rounded transition-[width] duration-700',
                        min === null || min > 10 ? 'bg-need' : 'bg-move',
                      )}
                      style={{ width: `${min === null ? 100 : (min / scale) * 100}%` }}
                    />
                  </span>
                  <b>{min === null ? t.none : t.min(min)}</b>
                </div>
              );
            })}
          </div>
          <p className="text-right text-sm leading-tight text-soft">
            <span className="big block text-[3.5rem] text-ink">{longest(pairs)}</span>
            {t.worst}
          </p>
        </>
      )}
      {!enough && <p className="flex-1 text-soft">{t.idle}</p>}
      {example ? (
        <Button look="plain" onClick={() => onExample(false)}>
          {t.hide}
        </Button>
      ) : (
        !enough && <Button onClick={() => onExample(true)}>{t.show}</Button>
      )}
    </section>
  );
}
