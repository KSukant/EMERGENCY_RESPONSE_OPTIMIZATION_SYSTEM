import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

/** Label, control, hint and error. Errors are dark text with an icon, never red. */
export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-soft">
          {hint}
        </p>
      )}
      <p
        id={`${id}-error`}
        aria-live="polite"
        className="mt-1 flex items-start gap-1.5 text-sm font-medium empty:hidden"
      >
        {error && <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />}
        {error}
      </p>
    </div>
  );
}
