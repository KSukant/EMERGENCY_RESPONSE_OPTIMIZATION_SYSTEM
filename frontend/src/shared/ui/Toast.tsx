import { cx } from '@/shared/lib/cx';
import { useToastStore } from './toast-store';

/** One live region for the whole app, so each message is announced once. */
export function Toast() {
  // Near the top: the bottom of a phone screen is where the main button is.
  const text = useToastStore((s) => s.text);
  return (
    <div
      role="status"
      className={cx(
        'pointer-events-none fixed top-16 left-1/2 z-50 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-lg bg-ink px-4.5 py-3 font-semibold text-page',
        'transition-[opacity,translate] duration-200',
        text ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0',
      )}
    >
      {text}
    </div>
  );
}
