import { Ward } from '@/shared/api/contract';
import type { Bed } from '@/shared/api/contract-desk';
import { useArrivalHistory } from '@/shared/api/hooks/use-hospital';
import { clock, day } from '@/shared/lib/time';
import { Roll } from '@/shared/ui/Roll';
import { ui } from '@/shared/ui/strings';
import { hospital as t } from '../strings';

/** Nobody is coming: what this hospital has free, and who came last. */
export function Standby({ beds }: { beds: Bed[] }) {
  const past = useArrivalHistory().data?.slice(0, 3);
  return (
    <>
      <div className="band band-ready grid gap-4 rounded-[14px] p-6">
        <h2 className="title text-[2.5rem]">{t.noOne}</h2>
        <dl className="m-0 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Ward.options.map((ward) => (
            <div key={ward} className="flex flex-col-reverse justify-end gap-2">
              <dt className="leading-tight">{t.freeIn(t.ward[ward])}</dt>
              <dd className="big m-0 text-[5rem]">
                <Roll>{beds.filter((b) => b.ward === ward && b.state === 'free').length}</Roll>
              </dd>
            </div>
          ))}
        </dl>
        <p>{t.noOneBody}</p>
      </div>
      {!!past?.length && (
        <div>
          <h3 className="mb-1 font-semibold">{t.lastArrivals}</h3>
          <ul className="m-0 list-none p-0">
            {past.map((p) => (
              <li key={p.caseId} className="flex min-h-12 items-center gap-4 border-t-[1.5px] border-line">
                <span className="flex-1 font-semibold">{ui.patientLine(ui.caseType[p.type], p.sex, p.age)}</span>
                <span className="text-soft">
                  {p.arrivedAt ? `${day(p.arrivedAt)}, ${clock(p.arrivedAt)}` : t.past.missing}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
