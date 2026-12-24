import { cx } from '@/shared/lib/cx';
import { ui } from './strings';

export function EmergencyFooter({ className }: { className?: string }) {
  return (
    <footer className={cx('text-sm text-soft', className)}>
      {ui.studentNote}{' '}
      <a
        href="tel:108"
        className="relative font-bold text-ink underline underline-offset-2 after:absolute after:-inset-x-3 after:-inset-y-3 after:content-['']"
      >
        {ui.number}
      </a>
      .
    </footer>
  );
}
