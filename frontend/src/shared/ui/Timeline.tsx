import { clock } from '@/shared/lib/time';
import { cx } from '@/shared/lib/cx';

/** The colour of who acted: red the caller, blue the crew, green the hospital, grey the system. */
const actor: Record<string, string> = Object.fromEntries(
  (
    [
      ['bg-need', ['sos', 'cancelled']],
      [
        'bg-move',
        ['accepted', 'crew', 'breakdown', 'no_patient', 'rejected', 'second', 'undo', 'reached', 'picked', 'arrived'],
      ],
      ['bg-ready', ['bed', 'doctor', 'trolley', 'hospital_accepted', 'hospital_problem', 'received']],
    ] as const
  ).flatMap(([colour, kinds]) => kinds.map((k) => [k, colour])),
);

type Item = { id: string; at: number; text: string; kind?: string };

export function Timeline({ items }: { items: Item[] }) {
  return (
    <ol className="m-0 list-none p-0">
      {items.map((e, i) => (
        <li
          key={e.id}
          className={cx(
            'grid grid-cols-[4.5rem_0.75rem_1fr] gap-3 text-[0.9375rem]',
            i === items.length - 1 && 'font-semibold',
          )}
        >
          <time className="py-3 font-normal text-soft" dateTime={new Date(e.at).toISOString()}>
            {clock(e.at)}
          </time>
          <span className="flex flex-col items-center" aria-hidden>
            <span
              className={cx('mt-4 size-3 shrink-0 rounded-full', (e.kind && actor[e.kind]) || 'bg-soft')}
            />
            {i < items.length - 1 && <span className="-mb-4 w-0.5 flex-1 bg-line" />}
          </span>
          <span className="py-3 break-words">{e.text}</span>
        </li>
      ))}
    </ol>
  );
}
