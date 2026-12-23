import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import { Spinner } from './Spinner';

const looks = {
  /** the driver's one next step */
  go: 'h-18 justify-center rounded-[14px] bg-move text-on text-[1.3125rem] font-extrabold wide',
  /** help is needed: the only red button */
  need: 'min-h-17 gap-4 rounded-[10px] bg-need px-4.5 py-2.5 text-left text-on-need hover:bg-need-press',
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  look?: keyof typeof looks;
  loading?: boolean;
  disabledReason?: string;
  icon?: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
};

export function BigActionButton({
  look = 'go',
  loading,
  disabledReason,
  icon,
  hint,
  children,
  className,
  ...rest
}: Props) {
  const id = useId();
  return (
    <span className="grid gap-1">
      <button
        type="button"
        {...rest}
        disabled={rest.disabled || !!disabledReason || loading}
        aria-busy={loading || undefined}
        aria-describedby={disabledReason ? id : undefined}
        className={cx(
          'flex w-full items-center transition-transform duration-[120ms] enabled:active:scale-[.985] disabled:opacity-55',
          looks[look],
          className,
        )}
      >
        {loading ? <Spinner /> : icon}
        <span className={cx(look === 'go' && loading && 'ml-2')}>
          {look === 'need' ? (
            <b className="wide block text-[1.1875rem] leading-tight font-bold">{children}</b>
          ) : (
            children
          )}
          {hint && <span className="block text-[0.9375rem]">{hint}</span>}
        </span>
      </button>
      {disabledReason && (
        <span id={id} className="text-sm text-soft">
          {disabledReason}
        </span>
      )}
    </span>
  );
}
