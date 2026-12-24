import { useState, type FormEvent } from 'react';
import { useUpdateCase } from '@/shared/api/hooks/use-cases';
import { Button } from '@/shared/ui/Button';
import { PhoneField } from '@/shared/ui/PhoneField';
import { Sheet } from '@/shared/ui/Sheet';
import { toast } from '@/shared/ui/toast-store';
import { patient as t } from '../strings';

/** A guest can leave a number. It opens in a sheet, so the case screen still fits the phone. */
export function GuestPhone({ caseId }: { caseId: string }) {
  const update = useUpdateCase(caseId);
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState('');
  const [tried, setTried] = useState(false);
  const digits = phone.replace(/\D/g, '');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (digits.length === 10) update.mutate({ phone: digits }, { onSuccess: () => toast(t.phoneSaved) });
  };

  return (
    <>
      <button type="button" className="link" onClick={() => setOpen(true)}>
        {t.addPhone}
      </button>
      <Sheet open={open} title={t.addPhone} onClose={() => setOpen(false)}>
        <form onSubmit={submit} noValidate className="grid gap-3">
          <p className="text-sm text-soft">{t.unverified}</p>
          <PhoneField
            label={t.phoneAsk}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={tried && digits.length !== 10 ? t.phoneRule : undefined}
          />
          <Button type="submit" loading={update.isPending} error={update.error?.message}>
            {t.savePhone}
          </Button>
        </form>
      </Sheet>
    </>
  );
}
