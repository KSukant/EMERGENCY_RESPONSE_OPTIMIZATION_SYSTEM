import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean; children: ReactNode };

export function Chip({ pressed, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      aria-pressed={pressed}
      className={cx(
        'min-h-14 rounded-[10px] border-[1.5px] px-3 text-[0.9375rem] font-semibold transition-transform duration-[120ms]',
        'enabled:active:scale-[.98] disabled:opacity-55',
        pressed ? 'border-ink bg-ink text-page' : 'border-field bg-transparent hover:bg-wash',
        className,
      )}
    >
      {children}
    </button>
  );
}
