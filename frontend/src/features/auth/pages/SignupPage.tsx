import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import type { SignupPending } from '@/shared/api/contract';
import { useSignup } from '@/shared/api/hooks/use-session';
import { Button } from '@/shared/ui/Button';
import { PageShell } from '@/shared/ui/PageShell';
import { PasswordField } from '@/shared/ui/PasswordField';
import { PhoneField } from '@/shared/ui/PhoneField';
import { TextField } from '@/shared/ui/TextField';
import { CodeStep } from '../components/CodeStep';
import { auth } from '../strings';

const t = auth.signup;
const rules = {
  length: (v: string) => v.length >= 8,
  letter: (v: string) => /[a-z]/i.test(v),
  number: (v: string) => /\d/.test(v),
};
const Signup = z.object({
  name: z.string().trim().min(1, t.nameRule).max(80, t.nameRule),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .pipe(z.string().length(10, auth.phoneRule)),
  password: z.string().refine((v) => Object.values(rules).every((ok) => ok(v)), t.rules.length),
});
type Values = z.infer<typeof Signup>;

export default function SignupPage() {
  const signup = useSignup();
  const [pending, setPending] = useState<SignupPending | null>(null);
  const [values, setValues] = useState<Values | null>(null);
  const { register, handleSubmit, control, formState } = useForm({
    resolver: zodResolver(Signup),
    defaultValues: { name: '', phone: '', password: '' },
  });
  const password = useWatch({ control, name: 'password' });
  // a rule is shown only while what has been typed breaks it
  const broken =
    password &&
    (Object.keys(rules) as (keyof typeof rules)[])
      .filter((key) => !rules[key](password))
      .map((key) => t.rules[key])
      .join('. ');

  /** moving between the two steps is a page change, so it moves like one */
  const step = (change: () => void) => {
    if (document.startViewTransition) document.startViewTransition(() => flushSync(change));
    else change();
  };

  const send = (v: Values) =>
    signup.mutate(v, {
      onSuccess: (p) =>
        step(() => {
          setValues(v);
          setPending(p);
        }),
    });

  return (
    <PageShell back="/" title={pending ? t.codeTitle : t.title}>
      {pending && values ? (
        <CodeStep
          pending={pending}
          resending={signup.isPending}
          onResend={() => send(values)}
          onBack={() => step(() => setPending(null))}
        />
      ) : (
        <form noValidate onSubmit={handleSubmit(send)} className="grid gap-3">
          <p className="text-soft">{t.lead}</p>
          <TextField
            label={t.name}
            autoComplete="name"
            error={formState.errors.name?.message}
            {...register('name')}
          />
          <PhoneField label={auth.phone} error={formState.errors.phone?.message} {...register('phone')} />
          <PasswordField
            label={t.password}
            autoComplete="new-password"
            error={broken || formState.errors.password ? broken || t.rules.length : undefined}
            {...register('password')}
          />
          {signup.error && (
            <p role="alert" className="font-semibold">
              {signup.error.code === 'phone_taken' ? t.taken : signup.error.message}{' '}
              {signup.error.code === 'phone_taken' && (
                <Link to="/" viewTransition className="inline-block py-3 underline">
                  {t.logInInstead}
                </Link>
              )}
            </p>
          )}
          <Button look="blue" type="submit" loading={signup.isPending}>
            {t.next}
          </Button>
        </form>
      )}
    </PageShell>
  );
}
