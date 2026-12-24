import { useState } from 'react';
import { Ward } from '@/shared/api/contract';
import type { Bed, WardCheck } from '@/shared/api/contract-desk';
import { useConfirmWard, useSetBed } from '@/shared/api/hooks/use-hospital';
import { cx } from '@/shared/lib/cx';
import { ago } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { Button } from '@/shared/ui/Button';
import { Roll } from '@/shared/ui/Roll';
import { Sheet } from '@/shared/ui/Sheet';
import { StatusStrip } from '@/shared/ui/StatusStrip';
import { toast } from '@/shared/ui/toast-store';
import { hospital as t } from '../strings';

const STALE_MS = 30 * 60_000;
const look = {
  free: 'border-field bg-page [&>i]:border-field',
  in_use: 'border-busy bg-busy text-busy-ink [&>i]:border-on-need [&>i]:bg-on-need',
  held: 'border-ready bg-ready text-on [&>i]:border-on [&>i]:bg-on',
};

/** Every bed by ward. One tap changes it; a held one asks first. */
export function BedBoard({ beds, checks }: { beds: Bed[]; checks: WardCheck[] }) {
  const set = useSetBed();
  const confirm = useConfirmWard();
  const now = useNow(5000);
  const [held, setHeld] = useState<Bed | null>(null);
  const change = (bed: Bed, state: 'free' | 'in_use', confirmHeld?: boolean) =>
    set.mutate({ id: bed.id, state, confirmHeld }, { onError: (e) => toast(e.message) });

  return (
    <div className="grid content-start gap-4 sm:grid-cols-2 min-[1001px]:grid-cols-1">
      <h2 className="col-span-full flex flex-wrap items-baseline justify-between gap-x-3 text-lg font-semibold text-soft">
        {t.beds} <small className="text-sm font-normal">{t.bedsHint}</small>
      </h2>
      {Ward.options.map((ward) => {
        const mine = beds.filter((b) => b.ward === ward);
        const checked = checks.find((c) => c.ward === ward)?.confirmedAt ?? now;
        return (
          <section key={ward} className="min-w-0">
            <h3 className="mb-2 flex flex-wrap items-baseline gap-x-3 font-semibold">
              {t.ward[ward]}
              <small className="flex-1 text-sm font-normal text-soft">{t.checked(ago(checked, now))}</small>
              <span className="font-normal text-soft">
                <Roll>{t.free(mine.filter((b) => b.state === 'free').length)}</Roll>
              </span>
            </h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-2">
              {mine.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={t.bed(t.ward[ward], b.number, b.state)}
                  onClick={() =>
                    b.state === 'held' ? setHeld(b) : change(b, b.state === 'free' ? 'in_use' : 'free')
                  }
                  className={cx(
                    'relative h-12 rounded-[10px] border-[1.5px] text-[0.9375rem] font-bold transition-colors duration-300',
                    look[b.state],
                  )}
                >
                  <i className="absolute inset-x-[22%] top-1.5 h-2.5 rounded-none border-[1.5px]" />
                  <span className="absolute inset-x-0 bottom-1.5">{b.number}</span>
                </button>
              ))}
            </div>
            {now - checked > STALE_MS && (
              <div className="mt-2 grid gap-2">
                <StatusStrip tone="notice">{t.stillRight}</StatusStrip>
                <Button onClick={() => confirm.mutate(ward, { onError: (e) => toast(e.message) })}>
                  {t.confirmWard(t.ward[ward])}
                </Button>
              </div>
            )}
          </section>
        );
      })}
      <Sheet open={!!held} title={t.heldTitle} onClose={() => setHeld(null)}>
        <p className="mb-4">{t.heldBody}</p>
        <div className="grid gap-2">
          <Button look="ink" onClick={() => setHeld(null)}>
            {t.keep}
          </Button>
          <Button
            onClick={() => {
              if (held) change(held, 'in_use', true);
              setHeld(null);
            }}
          >
            {t.giveAway}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
