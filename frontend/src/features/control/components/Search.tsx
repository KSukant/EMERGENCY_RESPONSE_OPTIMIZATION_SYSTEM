import { useRef, useState, type KeyboardEvent } from 'react';
import type { ControlBoard } from '@/shared/api/contract-desk';
import { cx } from '@/shared/lib/cx';
import { useKeys } from '@/shared/lib/use-keys';
import { inputClass } from '@/shared/ui/field-classes';
import { ui } from '@/shared/ui/strings';
import { control as t } from '../strings';

export type Found = { kind: 'case' | 'ambulance' | 'hospital'; id: string; text: string };

function everything(board: ControlBoard): Found[] {
  return [
    ...board.cases.map((c) => ({
      kind: 'case' as const,
      id: c.id,
      text: `${ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age)}. ${c.address}`,
    })),
    ...board.ambulances.map((a) => ({
      kind: 'ambulance' as const,
      id: a.id,
      text: t.search.ambulance(a.number, a.driverName),
    })),
    ...board.hospitals.map((h) => ({ kind: 'hospital' as const, id: h.id, text: h.name })),
  ];
}

/** "/" jumps here. Arrows move, Enter opens, Escape closes. */
export function Search({ board, onPick }: { board: ControlBoard; onPick: (f: Found) => void }) {
  const box = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [at, setAt] = useState(0);
  useKeys({ '/': () => box.current?.focus() });
  const words = q.trim().toLowerCase();
  const found = words
    ? everything(board)
        .filter((f) => f.text.toLowerCase().includes(words))
        .slice(0, 8)
    : [];

  const pick = (f: Found) => {
    setQ('');
    box.current?.blur();
    onPick(f);
  };
  const press = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      setQ('');
      box.current?.blur();
    } else if (e.key === 'Enter' && found[at]) pick(found[at]);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setAt(Math.max(0, Math.min(found.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1))));
    }
  };

  return (
    <div>
      <input
        ref={box}
        type="search"
        role="combobox"
        aria-label={t.search.label}
        aria-expanded={found.length > 0}
        aria-controls="found"
        aria-activedescendant={found[at] && `found-${found[at].id}`}
        placeholder={t.search.hint}
        className={inputClass}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setAt(0);
        }}
        onKeyDown={press}
      />
      <ul id="found" role="listbox" aria-label={t.search.label} className="m-0 list-none p-0">
        {found.map((f, i) => (
          <li
            key={f.id}
            id={`found-${f.id}`}
            role="option"
            aria-selected={i === at}
            onClick={() => pick(f)}
            className={cx(
              'flex min-h-11 cursor-pointer items-center border-b-[1.5px] border-line px-2 break-words',
              i === at && 'bg-wash font-semibold',
            )}
          >
            {f.text}
          </li>
        ))}
      </ul>
      {words && !found.length && <p className="px-2 py-2 text-soft">{t.search.none}</p>}
    </div>
  );
}
