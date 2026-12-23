import { clock } from '@/shared/lib/time';
import { cx } from '@/shared/lib/cx';

export function Timeline({ items }: { items: { id: string; at: number; text: string }[] }) {
  return (
    <ol className="m-0 list-none p-0">
      {items.map((e, i) => (
        <li
          key={e.id}
          className={cx(
            'grid grid-cols-[5rem_1fr] gap-2.5 border-t-[1.5px] border-line py-2.5 text-[0.9375rem]',
            i === items.length - 1 && 'font-semibold',
          )}
        >
          <time className="font-normal text-soft" dateTime={new Date(e.at).toISOString()}>
            {clock(e.at)}
          </time>
          <span className="break-words">{e.text}</span>
        </li>
      ))}
    </ol>
  );
}
