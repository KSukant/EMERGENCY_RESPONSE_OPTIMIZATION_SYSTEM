import { cx } from '@/shared/lib/cx';
import { ui } from './strings';

export function Skeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div aria-busy="true" aria-label={ui.loading} role="img" className={cx('grid gap-3 p-5', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <span
          key={i}
          className="h-5 rounded-[10px] bg-wash animate-[pulse-soft_1.4s_ease-in-out_infinite]"
          style={{ width: `${90 - (i % 3) * 18}%` }}
        />
      ))}
    </div>
  );
}
