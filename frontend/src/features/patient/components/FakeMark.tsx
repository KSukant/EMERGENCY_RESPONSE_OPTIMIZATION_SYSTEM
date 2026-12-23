import { useState } from 'react';
import type { User } from '@/shared/api/contract';
import { useAppeal } from '@/shared/api/hooks/use-session';
import { day } from '@/shared/lib/time';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { patient as t } from '../strings';

/** One fake mark, the appeal against it and what the admin said. */
export function FakeMark({ report }: { report: User['fakeReports'][number] }) {
  const appeal = useAppeal();
  const [text, setText] = useState('');
  return (
    <div className="grid gap-2">
      <p>{t.profile.fakeOn(day(report.at))}</p>
      {report.result ? (
        <p className="text-sm font-semibold">{t.profile.result[report.result]}</p>
      ) : report.appealed ? (
        <p className="text-sm text-soft">{t.profile.appealed}</p>
      ) : (
        <form
          className="grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            appeal.mutate({ caseId: report.caseId, text });
          }}
        >
          <TextField
            label={t.profile.appealWhy}
            value={text}
            maxLength={400}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" loading={appeal.isPending} error={appeal.error?.message}>
            {t.profile.appeal}
          </Button>
        </form>
      )}
    </div>
  );
}
