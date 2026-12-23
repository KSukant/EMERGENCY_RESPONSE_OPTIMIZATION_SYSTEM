import { Check, Clock } from 'lucide-react';
import type { CaseDetail } from '@/shared/api/contract';
import { PrepItem } from '@/shared/api/contract-desk';
import { usePrep } from '@/shared/api/hooks/use-hospital';
import { cx } from '@/shared/lib/cx';
import { toast } from '@/shared/ui/toast-store';
import { hospital as t } from '../strings';

/** Bed, doctor, trolley. Each fills green and shows at once on the other screens. */
export function PrepTiles({ c, gate }: { c: CaseDetail; gate: string }) {
  const prep = usePrep();
  const name = {
    bed: t.prep.bed.name(c.bedName),
    doctor: t.prep.doctor.name(c.doctorName),
    trolley: t.prep.trolley.name(gate),
  };
  return (
    <div className="grid overflow-hidden rounded-[14px] border-[1.5px] border-line sm:grid-cols-3">
      {PrepItem.options.map((item) => {
        const done = c.prep[item];
        return (
          <button
            key={item}
            type="button"
            aria-pressed={done}
            disabled={prep.isPending}
            onClick={() =>
              prep.mutate({ caseId: c.id, item, done: !done }, { onError: (e) => toast(e.message) })
            }
            className={cx(
              'relative isolate min-h-21 overflow-hidden border-line p-4 text-left sm:min-h-36 sm:border-l-[1.5px] sm:first:border-l-0 max-sm:border-t-[1.5px] max-sm:first:border-t-0',
              'before:absolute before:inset-0 before:-z-10 before:origin-bottom before:bg-ready before:transition-transform before:duration-700',
              done ? 'text-on before:scale-y-100' : 'before:scale-y-0',
            )}
          >
            <b className="title block text-xl leading-tight break-words">{name[item]}</b>
            <span className="mt-1 block text-[0.9375rem]">
              {done ? t.prep[item].done : t.prep[item].busy}
            </span>
            {done ? (
              <Check className="absolute right-4 bottom-3.5" size={26} strokeWidth={3} aria-hidden />
            ) : (
              <Clock className="absolute right-4 bottom-3.5 text-soft" size={24} aria-hidden />
            )}
          </button>
        );
      })}
    </div>
  );
}
