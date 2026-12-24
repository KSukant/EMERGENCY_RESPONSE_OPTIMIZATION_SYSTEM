import { ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

/** The whole row is the button. What is inside is built the first time it is opened. */
export function OpenRow({ head, children }: { head: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  return (
    <li className="border-t-[1.5px] border-line">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setSeen(true);
        }}
        className="flex min-h-16 w-full items-center gap-3 py-3 text-left"
      >
        <span className="flex-1 break-words">{head}</span>
        <ChevronRight
          size={20}
          className={cx('shrink-0 transition-transform duration-200', open && 'rotate-90')}
          aria-hidden
        />
      </button>
      <div className="fold" data-open={open || undefined}>
        <div>{seen && <div className="pb-3">{children}</div>}</div>
      </div>
    </li>
  );
}
