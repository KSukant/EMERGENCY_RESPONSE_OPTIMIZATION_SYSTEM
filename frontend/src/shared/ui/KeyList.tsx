import { useState } from 'react';
import { useKeys } from '@/shared/lib/use-keys';
import { Sheet } from './Sheet';
import { ui } from './strings';

/** "?" shows what each key does. */
export function KeyList({ keys }: { keys: readonly (readonly [string, string])[] }) {
  const [open, setOpen] = useState(false);
  useKeys({ '?': () => setOpen(true) });
  return (
    <>
      <button type="button" className="min-h-11 min-w-11 underline" onClick={() => setOpen(true)}>
        {ui.keys}
      </button>
      <Sheet open={open} title={ui.keys} onClose={() => setOpen(false)}>
        <dl className="m-0 grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-3">
          {keys.map(([key, does]) => (
            <div key={key} className="contents">
              <dt>
                <kbd className="rounded-[10px] border-[1.5px] border-field px-3 py-1 font-bold">{key}</kbd>
              </dt>
              <dd className="m-0">{does}</dd>
            </div>
          ))}
        </dl>
      </Sheet>
    </>
  );
}
