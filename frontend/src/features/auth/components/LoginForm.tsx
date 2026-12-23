import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { CircleAlert } from 'lucide-react';
import { z } from 'zod';
import { useDemoLogin, useLogin } from '@/shared/api/hooks/use-session';
import type { Role, User } from '@/shared/api/contract';
import { DEMO_MODE } from '@/shared/lib/api-mode';
import { takeReturn } from '@/shared/lib/routes';
import { useNow } from '@/shared/lib/use-now';
import { secondsLeft } from '@/shared/lib/time';
import { Button } from '@/shared/ui/Button';
import { PasswordField } from '@/shared/ui/PasswordField';
import { PhoneField } from '@/shared/ui/PhoneField';
import { toast } from '@/shared/ui/toast-store';
import { auth } from '../strings';

const Login = z.object({
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .pipe(z.string().length(10, auth.phoneRule)),
  password: z.string().min(1, auth.passwordRule),
});

export function LoginForm({
  role,
  waitUntil,
  onWait,
}: {
  role: Role;
  waitUntil: number;
  onWait: (until: number) => void;
}) {
  const navigate = useNavigate();
  const login = useLogin();
  const demo = useDemoLogin();
  const now = useNow(waitUntil ? 500 : 60_000);
  const wait = secondsLeft(waitUntil, now);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(Login),
    defaultValues: { phone: '', password: '' },
  });

  const open = (user: User) => {
    if (user.role !== role) toast(auth.opened(auth.screen[user.role]), 6000);
    navigate(takeReturn(user.role));
  };
  const submit = handleSubmit((v) =>
    login.mutate(v, {
      onSuccess: open,
      onError: (e) => {
        if (e.retryAfter) onWait(Date.now() + e.retryAfter * 1000);
      },
    }),
  );
  const failure = wait
    ? auth.waitFor(wait)
    : login.error && login.error.code !== 'too_many'
      ? login.error.code === 'wrong_login'
        ? auth.wrong
        : login.error.message
      : undefined;
  const info = auth.roles[role];

  return (
    <form noValidate onSubmit={submit} className="grid gap-2.5 pt-0.5 pb-3.5 pl-10.5 max-[860px]:pl-0.5">
      <PhoneField
        label={auth.phone}
        id={`phone-${role}`}
        error={formState.errors.phone?.message}
        {...register('phone')}
      />
      <PasswordField
        label={auth.password}
        autoComplete="current-password"
        error={formState.errors.password?.message}
        {...register('password')}
      />
      {failure && (
        <p role="alert" className="flex items-start gap-1.5 text-sm font-semibold">
          <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
          {failure}
        </p>
      )}
      <div className="grid grid-cols-[1fr_auto] items-start gap-2.5">
        <Button
          look="blue"
          type="submit"
          loading={login.isPending}
          disabled={wait > 0}
          className="min-h-12.5 w-full rounded-lg"
        >
          {auth.logIn}
        </Button>
        {DEMO_MODE && (
          <Button
            loading={demo.isPending}
            onClick={() => demo.mutate(role, { onSuccess: open })}
            className="min-h-12.5 rounded-lg"
          >
            {auth.tryDemo}
          </Button>
        )}
      </div>
      {demo.error && (
        <p role="alert" className="flex items-start gap-1.5 text-sm font-semibold">
          <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
          {demo.error.message}
        </p>
      )}
      <p className="text-sm text-soft">
        {info.note}{' '}
        {role === 'patient' && (
          <Link
            to="/signup"
            className="-my-2 inline-block py-3 font-semibold text-ink underline underline-offset-2"
          >
            {auth.createAccount}
          </Link>
        )}
      </p>
    </form>
  );
}
