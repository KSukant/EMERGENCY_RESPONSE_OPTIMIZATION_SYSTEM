import { useState, type FormEvent } from 'react';
import type { CrewReport } from '@/shared/api/contract';
import { Button } from '@/shared/ui/Button';
import { Chip } from '@/shared/ui/Chip';
import { TextField } from '@/shared/ui/TextField';
import { toast } from '@/shared/ui/toast-store';
import { driver } from '../strings';

const t = driver.drive;
const EMPTY: CrewReport = { awake: false, breathing: false, oxygen: false, note: '' };

/** Each tap is sent to the hospital at once. */
export function CrewForm({ report, onSend }: { report: CrewReport | null; onSend: (r: CrewReport) => void }) {
  const current = report ?? EMPTY;
  const [note, setNote] = useState(current.note);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSend({ ...current, note });
    toast(t.noteSent);
  };
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-3 gap-2">
        {(['awake', 'breathing', 'oxygen'] as const).map((key) => (
          <Chip
            key={key}
            pressed={current[key]}
            onClick={() => onSend({ ...current, note, [key]: !current[key] })}
          >
            {t.vitals[key]}
          </Chip>
        ))}
      </div>
      <form onSubmit={submit} className="grid grid-cols-[1fr_auto] items-end gap-2">
        <TextField label={t.note} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
        <Button
          type="submit"
          disabledReason={note === current.note ? t.noteSame : undefined}
          className="min-h-12"
        >
          {t.sendNote}
        </Button>
      </form>
    </div>
  );
}
