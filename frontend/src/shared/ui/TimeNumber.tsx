import { cx } from '@/shared/lib/cx';

/** The large time. Words such as "Here" are set smaller than digits. */
export function TimeNumber({
  value,
  unit,
  caption,
  className,
}: {
  value: string | number;
  unit?: string;
  caption: string;
  className?: string;
}) {
  const digits = typeof value === 'number';
  return (
    <div className={cx('flex flex-wrap items-end gap-x-3', className)}>
      <span className={cx('big', digits ? 'text-[5.25rem]' : 'text-[3.375rem] leading-[1.15]')}>
        {value}
        {unit && <small className="ml-1 text-[0.24em] font-bold tracking-normal">{unit}</small>}
      </span>
      <span
        className={cx(
          'flex-1 basis-32 pb-1 text-lg leading-tight font-semibold',
          digits ? 'max-w-[16ch]' : 'max-w-[24ch]',
        )}
      >
        {caption}
      </span>
    </div>
  );
}
