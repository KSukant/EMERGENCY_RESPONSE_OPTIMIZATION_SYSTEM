import { cx } from '@/shared/lib/cx';
import { dismissToast, useToastStore } from './toast-store';

/** One live region for the whole app, so each message is announced once. */
export function Toast() {
  // Near the top: the bottom of a phone screen is where the main button is.
  const { text, open, action } = useToastStore();
  return (
    <div
      className={cx(
        'fixed top-16 left-1/2 z-50 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-[10px] bg-ink px-4 py-1 font-semibold text-page',
        'transition-[opacity,translate,visibility] duration-200',
        open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-4 opacity-0',
      )}
    >
      <span role="status" className="py-2">
        {text}
      </span>
      {action && (
        <button
          type="button"
          className="min-h-11 font-bold underline underline-offset-4"
          onClick={() => {
            action.run();
            dismissToast();
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
