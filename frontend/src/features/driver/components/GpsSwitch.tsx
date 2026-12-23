import { DEMO_MODE } from '@/shared/lib/api-mode';
import { Toggle } from '@/shared/ui/Toggle';
import type { Presence } from '../hooks/use-presence';
import { driver as t } from '../strings';

/** Real or simulated position, and why real GPS could not be used. */
export function GpsSwitch({ presence }: { presence: Presence }) {
  const note =
    presence.gpsNote === 'blocked' ? t.gpsBlocked : presence.gpsNote === 'outside' ? t.gpsOutside : null;
  return (
    <>
      {DEMO_MODE && (
        <div>
          <Toggle label={t.realGps} checked={presence.realGps} onChange={presence.setRealGps} />
          {!presence.realGps && <p className="text-sm text-soft">{t.simulated}</p>}
        </div>
      )}
      {note && <p className="text-sm font-semibold">{note}</p>}
    </>
  );
}
