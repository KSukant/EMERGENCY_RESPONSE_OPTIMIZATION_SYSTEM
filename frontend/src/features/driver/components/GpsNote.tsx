import type { Presence } from '../hooks/use-presence';
import { driver as t } from '../strings';

/** Why the phone's GPS could not be used. */
export function GpsNote({ presence }: { presence: Presence }) {
  const note =
    presence.gpsNote === 'blocked' ? t.gpsBlocked : presence.gpsNote === 'outside' ? t.gpsOutside : null;
  return note && <p className="text-sm font-semibold">{note}</p>;
}
