import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { CaseDetail } from '@/shared/api/contract';
import { useUpdateCase } from '@/shared/api/hooks/use-cases';
import { shrinkImage } from '@/shared/lib/image';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { toast } from '@/shared/ui/toast-store';
import { patient as t } from '../strings';

/** Optional facts, added after help is already on the way. */
export function ExtrasSheet({ c, open, onClose }: { c: CaseDetail; open: boolean; onClose: () => void }) {
  const update = useUpdateCase(c.id);
  const [note, setNote] = useState(c.note);
  const [age, setAge] = useState(c.patient.age?.toString() ?? '');
  const [landmark, setLandmark] = useState(c.landmark);
  const [photo, setPhoto] = useState(c.photo);
  const [photoError, setPhotoError] = useState('');
  const badAge = age !== '' && !(Number.isInteger(Number(age)) && Number(age) >= 0 && Number(age) <= 120);

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const small = await shrinkImage(file);
    setPhotoError(small ? '' : t.photoBad);
    if (small) setPhoto(small);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (badAge) return;
    update.mutate(
      { note, landmark, photo, ...(age === '' ? {} : { age: Number(age) }) },
      {
        onSuccess: () => {
          toast(t.extrasSaved);
          onClose();
        },
      },
    );
  };

  return (
    <Sheet open={open} title={t.extras} onClose={onClose}>
      <form onSubmit={submit} noValidate className="grid gap-3">
        <TextField label={t.note} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
        <TextField
          label={t.age}
          inputMode="numeric"
          value={age}
          maxLength={3}
          error={badAge ? t.ageRule : undefined}
          onChange={(e) => setAge(e.target.value)}
        />
        <TextField
          label={t.landmark}
          value={landmark}
          maxLength={120}
          onChange={(e) => setLandmark(e.target.value)}
        />
        <TextField
          label={t.photo}
          type="file"
          accept="image/*"
          hint={t.photoHint}
          error={photoError || undefined}
          onChange={pick}
        />
        {photo && <img src={photo} alt={t.photoAlt} className="max-h-40 justify-self-start rounded-[10px]" />}
        <Button look="blue" type="submit" loading={update.isPending} error={update.error?.message}>
          {t.save}
        </Button>
      </form>
    </Sheet>
  );
}
