import { ChevronRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { SavedPerson } from '@/shared/api/contract';
import { useUpdateMe } from '@/shared/api/hooks/use-session';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Select';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { toast } from '@/shared/ui/toast-store';
import { patient as t } from '../strings';

type Relation = SavedPerson['relation'];
const RELATIONS: Relation[] = ['self', 'mother', 'father'];
const SEXES = ['', 'female', 'male', 'other'] as const;

function PersonForm({ saved, who, done }: { saved: SavedPerson[]; who: Relation | 'new'; done: () => void }) {
  const update = useUpdateMe();
  const missing = RELATIONS.filter((r) => !saved.some((p) => p.relation === r));
  const [relation, setRelation] = useState<Relation>(who === 'new' ? (missing[0] ?? 'self') : who);
  const old = saved.find((p) => p.relation === relation);
  const [name, setName] = useState(old?.name ?? '');
  const [age, setAge] = useState(old?.age?.toString() ?? '');
  const [sex, setSex] = useState<string>(old?.sex ?? '');
  const [tried, setTried] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!name.trim()) return;
    const person: SavedPerson = {
      id: old?.id ?? relation,
      relation,
      name: name.trim(),
      age: age ? Math.min(120, Number(age)) : undefined,
      sex: (sex || undefined) as SavedPerson['sex'],
    };
    const people = RELATIONS.flatMap((r) =>
      r === relation ? [person] : saved.filter((p) => p.relation === r),
    );
    update.mutate(people, {
      onSuccess: () => {
        toast(t.profile.saved);
        done();
      },
    });
  };

  return (
    <form noValidate onSubmit={submit} className="grid gap-3">
      {who === 'new' && (
        <Select
          label={t.profile.who}
          value={relation}
          onChange={(e) => setRelation(e.target.value as Relation)}
          options={missing.map((r) => ({ value: r, label: t.profile.relation[r] }))}
        />
      )}
      <TextField
        label={t.profile.name}
        maxLength={80}
        value={name}
        error={tried && !name.trim() ? t.profile.nameRule : undefined}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label={t.profile.age}
        inputMode="numeric"
        maxLength={3}
        value={age}
        onChange={(e) => setAge(e.target.value.replace(/\D/g, ''))}
      />
      <Select
        label={t.profile.sex}
        value={sex}
        onChange={(e) => setSex(e.target.value)}
        options={SEXES.map((s) => ({ value: s, label: t.profile.sexes[s] }))}
      />
      <Button look="blue" type="submit" loading={update.isPending} error={update.error?.message}>
        {t.profile.savePeople}
      </Button>
    </form>
  );
}

export function SavedPeople({ saved }: { saved: SavedPerson[] }) {
  const [who, setWho] = useState<Relation | 'new' | null>(null);
  const title =
    who === 'new' || !who ? t.profile.addTitle : t.profile.edit(t.profile.relation[who].toLowerCase());

  return (
    <section className="border-t-[1.5px] border-line pt-4 min-[900px]:border-t-0 min-[900px]:pt-0">
      <h2 className="title mb-2 text-[1.375rem] min-[900px]:text-[2.5rem]">{t.profile.people}</h2>
      <ul className="m-0 grid list-none gap-2 p-0">
        {saved.map((p) => (
          <li key={p.relation}>
            <button
              type="button"
              onClick={() => setWho(p.relation)}
              className="flex min-h-16 w-full items-center gap-3 rounded-[14px] bg-wash px-4 py-2 text-left min-[900px]:min-h-32 min-[900px]:px-8"
            >
              <span className="flex-1 break-words">
                <b className="block min-[900px]:text-[2rem]">{p.name}</b>
                <span className="text-soft">
                  {[t.profile.relation[p.relation], t.profile.summary(p.age, p.sex && t.profile.sexes[p.sex])]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </span>
              <ChevronRight size={20} className="shrink-0" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {saved.length < RELATIONS.length && (
        <Button look="plain" onClick={() => setWho('new')}>
          {t.profile.add}
        </Button>
      )}
      <Sheet open={!!who} title={title} onClose={() => setWho(null)}>
        {who && <PersonForm key={who} saved={saved} who={who} done={() => setWho(null)} />}
      </Sheet>
    </section>
  );
}
