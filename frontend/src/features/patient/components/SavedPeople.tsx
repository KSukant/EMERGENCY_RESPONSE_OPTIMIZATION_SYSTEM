import { useState, type FormEvent } from 'react';
import type { SavedPerson } from '@/shared/api/contract';
import { useUpdateMe } from '@/shared/api/hooks/use-session';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { toast } from '@/shared/ui/toast-store';
import { patient as t } from '../strings';

const RELATIONS = ['self', 'mother', 'father'] as const;

export function SavedPeople({ saved }: { saved: SavedPerson[] }) {
  const update = useUpdateMe();
  const [names, setNames] = useState(() =>
    Object.fromEntries(RELATIONS.map((r) => [r, saved.find((p) => p.relation === r)?.name ?? ''])),
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const people = RELATIONS.filter((r) => names[r].trim()).map((r) => ({
      ...saved.find((p) => p.relation === r),
      id: r,
      relation: r,
      name: names[r].trim(),
    }));
    update.mutate(people, { onSuccess: () => toast(t.profile.saved) });
  };

  return (
    <form onSubmit={submit} className="grid gap-3 border-t-[1.5px] border-line pt-4">
      <h2 className="title text-[1.375rem]">{t.profile.people}</h2>
      {RELATIONS.map((r) => (
        <TextField
          key={r}
          label={t.profile.nameFor(t.profile.relation[r])}
          maxLength={80}
          value={names[r]}
          onChange={(e) => setNames({ ...names, [r]: e.target.value })}
        />
      ))}
      <Button type="submit" loading={update.isPending} error={update.error?.message}>
        {t.profile.savePeople}
      </Button>
    </form>
  );
}
