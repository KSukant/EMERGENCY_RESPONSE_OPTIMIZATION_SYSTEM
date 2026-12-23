import type { OptionCheck } from '@/shared/api/contract-desk';
import { cx } from '@/shared/lib/cx';
import { control as t } from '../strings';

/** Everything that was looked at: removed ones struck through, the choice in green. */
export function Options({ options, chosen }: { options: OptionCheck[]; chosen: string | null }) {
  return (
    <ul className="m-0 list-none p-0">
      {options.map((o) => {
        const picked = o.id === chosen;
        const out = !o.passes;
        return (
          <li
            key={o.id}
            className={cx(
              'grid grid-cols-[1fr_auto] gap-x-3 border-t-[1.5px] border-line py-2',
              picked && '-mx-4 border-transparent bg-readybg px-4',
            )}
          >
            <b
              className={cx(
                'font-semibold break-words',
                out && 'text-soft line-through',
                picked && 'text-ready',
              )}
            >
              {o.name}
              <span className="sr-only">
                , {picked ? t.option.chosen : out ? t.option.fails : t.option.passes}
              </span>
            </b>
            <em className={cx('wide font-bold not-italic', out && 'text-soft', picked && 'text-ready')}>
              {t.option.min(o.minutes)}
            </em>
            <small className={cx('col-span-2 text-sm', !picked && 'text-soft')}>{o.reason}</small>
          </li>
        );
      })}
    </ul>
  );
}
