import { useState } from 'react';
import type { Position } from '@/shared/api/contract';
import { toPosition } from '@/shared/lib/city-plan';
import type { LocationStatus } from '@/shared/lib/location';
import { findPlace, PLACES } from '@/shared/lib/places';
import { MapView } from '@/shared/map/MapView';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { sos } from '../strings';

type Props = {
  pin: Position | null;
  address: string;
  status: LocationStatus;
  onPin: (p: Position) => void;
  /** the typed address was recognised; the words stay as typed */
  onFound: (p: Position) => void;
  onAddress: (text: string) => void;
  onRetry: () => void;
};

const CENTRE = toPosition([-6, -4]);

export function PlacePicker({ pin, address, status, onPin, onFound, onAddress, onRetry }: Props) {
  const [noMatch, setNoMatch] = useState(false);

  const type = (text: string) => {
    onAddress(text);
    const place = findPlace(text);
    if (place) onFound(place.position);
    setNoMatch(false);
  };

  return (
    <section className="grid gap-3">
      <p role="status" className="font-semibold">
        {pin && (status === 'blocked' || status === 'outside') ? sos.location.ok : sos.location[status]}
      </p>
      <MapView
        className="h-56 overflow-hidden rounded-[10px]"
        label={sos.mapLabel}
        facts={[pin ? sos.pinAt(address || `${pin.lat.toFixed(4)}, ${pin.lng.toFixed(4)}`) : sos.noPin]}
        camera={{ center: pin ?? CENTRE, zoom: pin ? 13 : 6 }}
        scene={{ pin }}
        onTap={onPin}
      />
      <TextField
        label={sos.address}
        hint={sos.addressHint}
        list="places"
        value={address}
        maxLength={200}
        error={noMatch && !pin ? sos.noMatch : undefined}
        onChange={(e) => type(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && setNoMatch(address.length > 0 && !findPlace(address))}
        onBlur={() => setNoMatch(address.length > 0 && !findPlace(address))}
      />
      <datalist id="places">
        {PLACES.map((p) => (
          <option key={p.name} value={p.name} />
        ))}
      </datalist>
      {status !== 'asking' && status !== 'ok' && (
        <Button look="plain" onClick={onRetry}>
          {sos.tryLocation}
        </Button>
      )}
    </section>
  );
}
