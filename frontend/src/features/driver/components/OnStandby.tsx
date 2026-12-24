import type { DriverState } from '@/shared/api/contract';
import { useDuty } from '@/shared/api/hooks/use-driver';
import { mainRoad } from '@/shared/lib/places';
import { ago } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { MapView } from '@/shared/map/MapView';
import { BigActionButton } from '@/shared/ui/BigActionButton';
import { Button } from '@/shared/ui/Button';
import { Roll } from '@/shared/ui/Roll';
import type { Presence } from '../hooks/use-presence';
import { driver as t } from '../strings';
import { GpsNote } from './GpsNote';

/** Off duty, or on duty and free: the map, and beside it what matters now. */
export function OnStandby({ d, presence }: { d: DriverState; presence: Presence }) {
  const duty = useDuty();
  const now = useNow();
  const a = d.ambulance;
  const road = mainRoad(a.position);
  return (
    <div className="land-split flex min-h-0 flex-1 flex-col min-[900px]:flex-row">
      <MapView
        className="min-h-40 flex-1"
        label={t.mapLabel}
        facts={[a.onDuty ? t.freeTitle : t.offTitle, t.unit(a.number, a.type)]}
        camera={{ center: a.position, zoom: 12 }}
        scene={{ ambulances: [{ id: a.id, label: a.number, position: a.position, heading: a.heading }] }}
      />
      <div className="land-panel duty-panel flex flex-col gap-4 p-5">
        <div>
          <h1 className="title text-[2.25rem] min-[900px]:text-[3rem]">
            {a.onDuty ? t.freeTitle : t.name(a.number)}
          </h1>
          <p className="text-soft">{a.onDuty ? t.unit(a.number, a.type) : t.offBody}</p>
        </div>
        {a.onDuty && (
          <div className="rounded-[14px] bg-wash p-4">
            <p className="text-soft">{t.mainRoad}</p>
            <p className="wide text-[1.75rem] leading-tight font-extrabold">{road.name}</p>
            <p>{t.roadAway(road.metres)}</p>
          </div>
        )}
        <dl className="m-0 grid grid-cols-2 gap-3 border-t-[1.5px] border-line pt-3">
          {(
            [
              [d.today.trips, t.trips(d.today.trips)],
              [d.today.patients, t.handed(d.today.patients)],
            ] as const
          ).map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-soft">{label}</dt>
              <dd className="big m-0 text-[3.5rem] min-[900px]:text-[5rem]">
                <Roll>{value}</Roll>
              </dd>
            </div>
          ))}
        </dl>
        <div className="keep-low mt-auto grid gap-2">
          {a.onDuty ? (
            <>
              <GpsNote presence={presence} />
              {!presence.awake && <p className="text-sm font-semibold">{t.noWakeLock}</p>}
              <p className="text-sm text-soft">{t.lastGps(ago(a.lastSeenAt, now))}</p>
              <Button loading={duty.isPending} error={duty.error?.message} onClick={() => duty.mutate(false)}>
                {t.goOff}
              </Button>
            </>
          ) : (
            <>
              <BigActionButton loading={duty.isPending} onClick={() => duty.mutate(true)}>
                {t.goOn}
              </BigActionButton>
              {duty.error && <p role="alert">{duty.error.message}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
