import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { z } from 'zod';
import type { SignupPending } from '@/shared/api/contract';
import { useVerify } from '@/shared/api/hooks/use-session';
import { secondsLeft } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { Button } from '@/shared/ui/Button';
import { CodeField } from '@/shared/ui/CodeField';
import { auth } from '../strings';

const t = auth.signup;
const Code = z.object({ code: z.string().regex(/^\d{6}$/, t.codeRule) });

type Props = { pending: SignupPending; onResend: () => void; resending: boolean; onBack: () => void };

export function CodeStep({ pending, onResend, resending, onBack }: Props) {
  const navigate = useNavigate();
  const verify = useVerify();
  const wait = secondsLeft(pending.resendAt, useNow(500));
  const { register, handleSubmit, setValue, formState } = useForm({
    resolver: zodResolver(Code),
    defaultValues: { code: '' },
  });
  const submit = handleSubmit(({ code }) =>
    verify.mutate(
      { phone: pending.phone, code },
      { onSuccess: () => navigate('/patient', { viewTransition: true }) },
    ),
  );

  return (
    <form noValidate onSubmit={submit} className="grid gap-3">
      <p>{t.codeSent(pending.phone)}</p>
      {pending.demoCode && (
        <button
          type="button"
          className="min-h-11 rounded-[10px] bg-wash p-3 text-left font-semibold"
          onClick={() => setValue('code', pending.demoCode!, { shouldValidate: true })}
        >
          {t.demoCode(pending.demoCode)}
        </button>
      )}
      <CodeField
        label={t.code}
        error={formState.errors.code?.message ?? verify.error?.message}
        {...register('code')}
      />
      <Button look="blue" type="submit" loading={verify.isPending}>
        {t.verify}
      </Button>
      <Button onClick={onResend} loading={resending} disabledReason={wait ? t.resendIn(wait) : undefined}>
        {t.resend}
      </Button>
      <Button look="plain" onClick={onBack}>
        {t.change}
      </Button>
    </form>
  );
}
