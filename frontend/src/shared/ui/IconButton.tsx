import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import { Spinner } from './Spinner';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  loading?: boolean;
  children: ReactNode;
};

export function IconButton({ label, loading, className, children, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      aria-label={label}
      title={label}
      disabled={rest.disabled || loading}
      className={cx(
        'grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-field bg-page text-ink',
        'transition-transform duration-[120ms] hover:bg-wash enabled:active:scale-95 disabled:opacity-55',
        className,
      )}
    >
      {loading ? <Spinner /> : children}
    </button>
  );
}
