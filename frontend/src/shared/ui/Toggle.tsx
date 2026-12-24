import { cx } from '@/shared/lib/cx';

type Props = {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabledReason?: string;
  loading?: boolean;
};

export function Toggle({ label, checked, onChange, disabledReason, loading }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-busy={loading || undefined}
      disabled={!!disabledReason || loading}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[10px] text-left font-semibold disabled:opacity-55"
    >
      <span>
        {label}
        {disabledReason && <span className="block text-sm font-normal text-soft">{disabledReason}</span>}
      </span>
      <span
        className={cx(
          'relative h-7 w-12.5 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-ready' : 'bg-off',
        )}
      >
        <span
          className={cx(
            'absolute top-[3px] left-[3px] size-5.5 rounded-full bg-on-need transition-transform duration-200',
            checked && 'translate-x-5.5',
          )}
        />
      </span>
    </button>
  );
}
