import { useState } from 'react';
import { useCancelCase } from '@/shared/api/hooks/use-cases';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { Select } from '@/shared/ui/Select';
import { patient as t } from '../strings';

export function CancelDialog({
  caseId,
  open,
  onClose,
}: {
  caseId: string;
  open: boolean;
  onClose: () => void;
}) {
  const cancel = useCancelCase(caseId);
  const [reason, setReason] = useState('');
  const [tried, setTried] = useState(false);
  return (
    <Dialog open={open} title={t.cancelTitle} onClose={onClose}>
      <div className="grid gap-3">
        <p>{t.cancelNote}</p>
        <Select
          label={t.reasonLabel}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          options={[{ value: '', label: t.chooseReason }, ...t.reasons.map((r) => ({ value: r, label: r }))]}
          error={tried && !reason ? t.reasonRule : undefined}
        />
        <Button
          look="ink"
          loading={cancel.isPending}
          error={cancel.error?.message}
          onClick={() => {
            setTried(true);
            if (reason) cancel.mutate(reason, { onSuccess: onClose });
          }}
        >
          {t.confirmCancel}
        </Button>
        <Button onClick={onClose}>{t.keep}</Button>
      </div>
    </Dialog>
  );
}
