import { useState } from 'react';
import type { Position } from '@/shared/api/contract';
import { findPlace, PLACES } from '@/shared/lib/places';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { sos } from '../strings';

type Props = {
  open: boolean;
  address: string;
  onClose: () => void;
  onPick: (text: string, p?: Position) => void;
};

/** Type a place and tap a match. Words we do not know are kept as a note for the driver. */
export function AddressSheet(props: Props) {
  return (
    <Sheet open={props.open} title={sos.address} onClose={props.onClose}>
      <Form {...props} />
    </Sheet>
  );
}

function Form({ address, onPick }: Props) {
  const [text, setText] = useState(address);
  const words = text.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = words.length
    ? PLACES.filter((p) => words.every((w) => p.name.toLowerCase().includes(w))).slice(0, 5)
    : [];
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onPick(text.trim(), (findPlace(text) ?? matches[0])?.position);
      }}
    >
      <TextField
        label={sos.addressLabel}
        hint={sos.addressHint}
        value={text}
        maxLength={200}
        autoFocus
        onChange={(e) => setText(e.target.value)}
      />
      <ul className="m-0 grid list-none p-0">
        {matches.map((p) => (
          <li key={p.name} className="border-t-[1.5px] border-line">
            <button
              type="button"
              onClick={() => onPick(p.name, p.position)}
              className="min-h-12 w-full text-left font-semibold"
            >
              {p.name}
            </button>
          </li>
        ))}
      </ul>
      {words.length > 0 && !matches.length && <p className="text-sm text-soft">{sos.noMatch}</p>}
      <Button look="ink" type="submit">
        {sos.useAddress}
      </Button>
    </form>
  );
}
