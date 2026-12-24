import { LocateFixed, Pencil } from 'lucide-react';
import { useState } from 'react';
import type { Position } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { toPosition } from '@/shared/lib/city-plan';
import type { LocationStatus } from '@/shared/lib/location';
import { addressFor } from '@/shared/lib/places';
import { MapView } from '@/shared/map/MapView';
import { IconButton } from '@/shared/ui/IconButton';
import { sos } from '../strings';
import { AddressSheet } from './AddressSheet';

type Props = {
  pin: Position | null;
  address: string;
  status: LocationStatus;
  onPin: (p: Position) => void;
  onAddress: (text: string, p?: Position) => void;
  onRetry: () => void;
};

const CENTRE = toPosition([-6, -4]);

/** The pin stays in the middle and the map moves under it: one thumb, no aiming. */
export function PlacePicker({ pin, address, status, onPin, onAddress, onRetry }: Props) {
  const [typing, setTyping] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [centre, setCentre] = useState<Position>(CENTRE);
  const shown = pin ?? centre;
  const settled = !!pin && !dragging;
  const note = pin && status !== 'weak' ? sos.location.ok : sos.location[status];

  return (
    <section className="relative flex min-h-60 flex-1 flex-col">
      <MapView
        className="relative flex-1"
        label={sos.mapLabel}
        facts={[pin ? sos.pinAt(address || addressFor(pin)) : sos.noPin]}
        camera={{ center: shown, zoom: pin ? 13 : 8, anchorY: 0.62 }}
        scene={{}}
        still
        onTap={onPin}
        onMove={(p, done) => {
          setDragging(!done);
          setCentre(p);
          if (done) onPin(p);
        }}
      />
      <div className={cx('sos-pin', settled && 'is-down')} aria-hidden>
        <i className="sos-ring" />
        <i className="sos-stem" />
        <i className="sos-ball vt-need" />
      </div>
      <div className="absolute inset-x-3 top-3 grid max-w-md">
        <button
          type="button"
          onClick={() => setTyping(true)}
          className="flex min-h-13 items-center gap-3 rounded-[10px] border-[1.5px] border-field bg-page px-4 text-left"
        >
          <span className="flex-1">
            <b className="block leading-tight font-semibold break-words">
              {dragging ? sos.moving : address || sos.typeAddress}
            </b>
            <span role="status" className="block text-sm leading-tight text-soft">
              {note}
            </span>
          </span>
          <Pencil size={18} aria-hidden />
          <span className="sr-only">{sos.changeAddress}</span>
        </button>
      </div>
      <IconButton label={sos.tryLocation} onClick={onRetry} className="absolute right-3 bottom-3">
        <LocateFixed size={20} aria-hidden />
      </IconButton>
      <AddressSheet
        open={typing}
        address={address}
        onClose={() => setTyping(false)}
        onPick={(text, p) => {
          onAddress(text, p);
          setTyping(false);
        }}
      />
    </section>
  );
}
