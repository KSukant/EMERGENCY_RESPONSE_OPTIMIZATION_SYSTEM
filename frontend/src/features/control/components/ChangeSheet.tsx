import { useState } from 'react';
import type { OptionCheck } from '@/shared/api/contract-desk';
import { useCloseCase, useOverride } from '@/shared/api/hooks/use-control';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { toast } from '@/shared/ui/toast-store';
import { control as t } from '../strings';
import { Options } from './Options';

export type Change = 'ambulance' | 'hospital' | 'cancel';
type Props = {
  caseId: string;
  change: Change;
  options: OptionCheck[];
  current: string | null;
  onClose: () => void;
};

/** A change needs a choice that passes and a written reason. */
export function ChangeSheet({ caseId, change, options, current, onClose }: Props) {
  const override = useOverride();
  const cancel = useCloseCase();
  const [pick, setPick] = useState('');
  const [reason, setReason] = useState('');
  const able = options.filter((o) => o.passes && o.id !== current).slice(0, 3);
  const unable = options.filter((o) => !o.passes);
  const short = reason.trim().length < 5;
  const finish = {
    onSuccess: () => {
      toast(t.override.done);
      onClose();
    },
  };
  const send = () => {
    if (change === 'cancel') return cancel.mutate({ caseId, reason }, finish);
    override.mutate(
      { caseId, reason, [change === 'ambulance' ? 'ambulanceId' : 'hospitalId']: pick },
      finish,
    );
  };

  return (
    <Sheet open title={t.override[change]} onClose={onClose}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        {change !== 'cancel' && (
          <fieldset className="m-0 border-0 p-0">
            <legend className="font-semibold">{t.override.choose}</legend>
            {!able.length && <p className="text-soft">{t.override.noneAble}</p>}
            {able.map((o) => (
              <label
                key={o.id}
                className="flex min-h-14 items-center gap-3 border-t-[1.5px] border-line py-2"
              >
                <input
                  type="radio"
                  name="pick"
                  className="size-5 accent-move"
                  checked={pick === o.id}
                  onChange={() => setPick(o.id)}
                />
                <span className="flex-1">
                  <b className="block">{o.name}</b>
                  <small className="text-sm text-soft">{o.reason}</small>
                </span>
                <em className="wide font-bold not-italic">{t.option.min(o.minutes)}</em>
              </label>
            ))}
          </fieldset>
        )}
        {change !== 'cancel' && unable.length > 0 && (
          <details>
            <summary className="min-h-11 cursor-pointer py-2 font-semibold">
              {t.override.failing} ({unable.length})
            </summary>
            <Options options={unable} chosen={null} />
          </details>
        )}
        {change === 'hospital' && <p className="text-sm text-soft">{t.override.driverConfirms}</p>}
        <div className="grid grid-cols-2 gap-2">
          {t.override.reasons.map((r) => (
            <Chip key={r} pressed={reason === r} className="min-h-11!" onClick={() => setReason(r)}>
              {r}
            </Chip>
          ))}
        </div>
        <TextField
          label={t.override.reason}
          hint={t.override.reasonHint}
          value={reason}
          maxLength={200}
          onChange={(e) => setReason(e.target.value)}
        />
        <Button
          type="submit"
          look="ink"
          disabledReason={
            change !== 'cancel' && !pick ? t.override.pickFirst : short ? t.override.reasonShort : undefined
          }
          loading={override.isPending || cancel.isPending}
          error={override.error?.message ?? cancel.error?.message}
        >
          {change === 'cancel' ? t.override.confirmCancel : t.override.confirm}
        </Button>
      </form>
    </Sheet>
  );
}
