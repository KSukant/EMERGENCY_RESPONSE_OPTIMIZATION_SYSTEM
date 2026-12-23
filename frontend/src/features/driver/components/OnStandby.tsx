import { useNavigate } from 'react-router';
import type { DriverState } from '@/shared/api/contract';
import { useDuty } from '@/shared/api/hooks/use-driver';
import { useLogout } from '@/shared/api/hooks/use-session';
import { DEMO_MODE } from '@/shared/lib/api-mode';
import { ago } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { MapView } from '@/shared/map/MapView';
import { BigActionButton } from '@/shared/ui/BigActionButton';
import { Button } from '@/shared/ui/Button';
import { Toggle } from '@/shared/ui/Toggle';
import type { usePresence } from '../hooks/use-presence';
import { driver as t } from '../strings';

/** Off duty, or on duty and free. */
export function OnStandby({ d, presence }: { d: DriverState; presence: ReturnType<typeof usePresence> }) {
  const duty = useDuty();
  const logout = useLogout();
  const navigate = useNavigate();
  const now = useNow();
  const a = d.ambulance;
  const gpsNote =
    presence.gpsNote === 'blocked' ? t.gpsBlocked : presence.gpsNote === 'outside' ? t.gpsOutside : null;

  if (!a.onDuty) {
    return (
      <div className="flex flex-1 flex-col gap-4 p-5">
        <h1 className="title text-[1.75rem]">{t.offTitle}</h1>
        <p className="text-soft">{t.offBody}</p>
        <p className="border-t-[1.5px] border-line pt-3 font-semibold">
          {t.today(d.today.trips, d.today.patients)}
        </p>
        <div className="mt-auto grid gap-3">
          <BigActionButton loading={duty.isPending} onClick={() => duty.mutate(true)}>
            {t.goOn}
          </BigActionButton>
          <Button look="plain" onClick={() => void logout().then(() => navigate('/'))}>
            {t.logout}
          </Button>
        </div>
        {duty.error && <p role="alert">{duty.error.message}</p>}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MapView
        className="min-h-64 flex-1"
        label={t.mapLabel}
        facts={[t.freeTitle, t.unit(a.number, a.type)]}
        camera={{ center: a.position, zoom: 12 }}
        scene={{ ambulances: [{ id: a.id, label: a.number, position: a.position, heading: a.heading }] }}
      />
      <div className="grid gap-3 px-5.5 pt-4.5 pb-5">
        <div>
          <h1 className="wide text-[1.375rem] font-bold">{t.freeTitle}</h1>
          <p className="text-[0.9375rem] text-soft">{t.freeBody}</p>
          <p className="text-[0.9375rem] text-soft">{t.lastGps(ago(a.lastSeenAt, now))}</p>
        </div>
        {DEMO_MODE && (
          <div>
            <Toggle label={t.realGps} checked={presence.realGps} onChange={presence.setRealGps} />
            {!presence.realGps && <p className="text-sm text-soft">{t.simulated}</p>}
          </div>
        )}
        {gpsNote && <p className="text-sm font-semibold">{gpsNote}</p>}
        {!presence.awake && <p className="text-sm font-semibold">{t.noWakeLock}</p>}
        <Button loading={duty.isPending} error={duty.error?.message} onClick={() => duty.mutate(false)}>
          {t.goOff}
        </Button>
      </div>
    </div>
  );
}
