import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import { Spinner } from './Spinner';

const looks = {
  blue: 'min-h-16! min-[900px]:min-h-14! bg-move border-move text-on hover:brightness-90',
  outline: 'bg-transparent border-field text-ink hover:bg-wash',
  ink: 'min-h-16! min-[900px]:min-h-14! bg-ink border-ink text-page hover:opacity-90',
  plain: 'bg-transparent border-transparent text-ink underline underline-offset-4 hover:bg-wash',
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  look?: keyof typeof looks;
  loading?: boolean;
  disabledReason?: string;
  error?: string;
  children: ReactNode;
};

export function Button({
  look = 'outline',
  loading,
  disabledReason,
  error,
  className,
  children,
  ...rest
}: ButtonProps) {
  const id = useId();
  const note = error ?? disabledReason;
  return (
    <span className="grid gap-1">
      <button
        type="button"
        {...rest}
        disabled={rest.disabled || !!disabledReason || loading}
        aria-busy={loading || undefined}
        aria-describedby={note ? id : undefined}
        className={cx(
          'inline-flex min-h-13 items-center justify-center gap-2 rounded-[10px] border-[1.5px] px-4 font-bold',
          'transition-transform duration-[120ms] enabled:active:scale-[.98] disabled:opacity-55',
          looks[look],
          className,
        )}
      >
        {loading && <Spinner />}
        {children}
      </button>
      {note && (
        <span
          id={id}
          role={error ? 'alert' : undefined}
          className={cx('text-sm', error ? 'font-semibold' : 'text-soft')}
        >
          {note}
        </span>
      )}
    </span>
  );
}
