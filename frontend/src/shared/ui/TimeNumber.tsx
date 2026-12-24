import { cx } from '@/shared/lib/cx';

/** The large time. Words such as "Here" are set smaller than digits. */
export function TimeNumber({
  value,
  unit,
  caption,
  className,
  small,
  huge,
}: {
  value: string | number;
  unit?: string;
  caption: string;
  className?: string;
  /** for screens where the main button and the map need the room */
  small?: boolean;
  /** on a laptop beside the map the time is the biggest thing on the screen */
  huge?: boolean;
}) {
  const digits = typeof value === 'number';
  return (
    <div className={cx('flex flex-wrap items-end gap-x-3', className)}>
      <span
        className={cx(
          'big overflow-clip',
          !digits && 'pb-1 leading-none!',
          small ? (digits ? 'text-[3.5rem]' : 'text-[2.5rem]') : digits ? 'text-[4.75rem]' : 'text-[3.375rem]',
          huge && (digits ? 'min-[900px]:text-[min(9rem,19vh)]' : 'min-[900px]:text-[min(5.5rem,12vh)]'),
        )}
      >
        {/* a new key makes the new number roll in */}
        <span key={value} className="roll">
          {value}
        </span>
        {unit && <small className="ml-1 text-[max(0.875rem,0.24em)] font-bold tracking-normal">{unit}</small>}
      </span>
      <span
        className={cx(
          'flex-1 basis-32 pb-1 text-lg leading-tight font-semibold',
          digits ? 'max-w-[18ch]' : 'max-w-[24ch]',
        )}
      >
        {caption}
      </span>
    </div>
  );
}
