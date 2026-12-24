import { Baby, CarFront, CircleHelp, HeartPulse, Plus, Wind } from 'lucide-react';
import { CaseType } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { Spinner } from '@/shared/ui/Spinner';
import { sos } from '../strings';

const icons = {
  heart: HeartPulse,
  crash: CarFront,
  breathing: Wind,
  birth: Baby,
  other: Plus,
  unsure: CircleHelp,
};
const choices = [...CaseType.options, 'unsure'] as const;

type Props = {
  disabled: boolean;
  needsPin: boolean;
  /** the tile that was tapped and is being sent */
  sending: (typeof choices)[number] | null;
  /** no type means "not sure", which is treated as critical */
  onChoose: (type?: CaseType) => void;
};

/** One tap sends. Six tiles, so nothing is below the fold on a small phone. */
export function TypeChoice({ disabled, needsPin, sending, onChoose }: Props) {
  return (
    <section
      aria-labelledby="what"
      className="grid gap-3 px-4 pt-4 pb-4 min-[900px]:flex-1 min-[900px]:grid-rows-[auto_minmax(0,1fr)] min-[900px]:px-6 min-[900px]:pt-0 min-[900px]:pb-6"
    >
      <div>
        <h2 id="what" className="title text-[1.375rem] min-[900px]:text-[2.5rem]">
          {sos.what}
        </h2>
        <p className="text-[0.9375rem] text-soft">{needsPin ? sos.pinFirst : sos.oneTap}</p>
      </div>
      <div className="grid grid-cols-3 gap-2 min-[900px]:grid-cols-2 min-[900px]:auto-rows-fr">
        {choices.map((type) => {
          const Icon = icons[type];
          const mine = sending === type;
          return (
            <button
              key={type}
              type="button"
              disabled={disabled || (!!sending && !mine)}
              aria-busy={mine || undefined}
              onClick={() => !sending && onChoose(type === 'unsure' ? undefined : type)}
              className={cx(
                'grid min-h-23 content-center justify-items-center gap-2 rounded-[10px] border-[1.5px] px-1 text-[0.9375rem] font-bold',
                'transition-[transform,opacity,background-color] duration-150 enabled:active:scale-[.97] disabled:opacity-45',
                'min-[900px]:text-xl min-[900px]:[&_svg]:size-12',
                mine
                  ? 'border-need-fill bg-need-fill text-on-need'
                  : type === 'unsure'
                    ? 'border-ink bg-ink text-page'
                    : 'border-field enabled:hover:bg-wash',
              )}
            >
              {mine ? <Spinner /> : <Icon size={28} strokeWidth={1.9} aria-hidden />}
              {mine ? sos.sending : type === 'unsure' ? sos.unsure : sos.types[type]}
            </button>
          );
        })}
      </div>
    </section>
  );
}
