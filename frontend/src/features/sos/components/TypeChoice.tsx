import { Baby, CarFront, HeartPulse, Plus, Wind } from 'lucide-react';
import { CaseType } from '@/shared/api/contract';
import { useNow } from '@/shared/lib/use-now';
import { secondsLeft } from '@/shared/lib/time';
import { Button } from '@/shared/ui/Button';
import { sos } from '../strings';

const icons = { heart: HeartPulse, crash: CarFront, breathing: Wind, birth: Baby, other: Plus };

type Props = {
  disabled: boolean;
  needsPin: boolean;
  sending: boolean;
  /** when the countdown to "send as critical" ends, or 0 */
  deadline: number;
  onSendNow: () => void;
  onChoose: (type: CaseType) => void;
};

export function TypeChoice({ disabled, needsPin, sending, deadline, onSendNow, onChoose }: Props) {
  const left = secondsLeft(deadline, useNow(250));
  return (
    <section aria-labelledby="what" className="grid gap-3">
      <h2 id="what" className="title text-[1.375rem]">
        {sos.what}
      </h2>
      {needsPin && <p className="text-sm text-soft">{sos.pinFirst}</p>}
      <div className="grid grid-cols-2 gap-2">
        {CaseType.options.map((type) => {
          const Icon = icons[type];
          return (
            <button
              key={type}
              type="button"
              disabled={disabled || sending}
              onClick={() => onChoose(type)}
              className="flex min-h-18 items-center gap-3 rounded-[14px] border-[1.5px] border-field px-4 text-left text-lg font-bold transition-transform duration-[120ms] last:col-span-2 enabled:hover:bg-wash enabled:active:scale-[.98] disabled:opacity-55"
            >
              <Icon size={28} aria-hidden />
              {sos.types[type]}
            </button>
          );
        })}
      </div>
      <Button look="ink" onClick={onSendNow} loading={sending} disabled={disabled || deadline > 0}>
        {sending ? sos.sending : sos.sendNow}
      </Button>
      {deadline > 0 && !sending && (
        <p role="status" className="font-semibold">
          <span aria-hidden>{sos.countdown(left)}</span>
          <span className="sr-only">{sos.countdown(10)}</span>
        </p>
      )}
    </section>
  );
}
