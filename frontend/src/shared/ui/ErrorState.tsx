import { CircleAlert } from 'lucide-react';
import { Button } from './Button';
import { ui } from './strings';

export function ErrorState({
  message = ui.somethingWrong,
  onRetry,
  loading,
}: {
  message?: string;
  onRetry?: () => void;
  loading?: boolean;
}) {
  return (
    <div role="alert" className="grid justify-items-start gap-3 p-5">
      <p className="flex items-start gap-2 font-semibold">
        <CircleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
        {message}
      </p>
      {onRetry && (
        <Button onClick={onRetry} loading={loading}>
          {ui.retry}
        </Button>
      )}
    </div>
  );
}
