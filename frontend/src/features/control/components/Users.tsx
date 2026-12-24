import { useState } from 'react';
import { Role } from '@/shared/api/contract';
import { useCreateUser, useSetActive, useUsers, type NewUser } from '@/shared/api/hooks/use-admin';
import { useHospitals } from '@/shared/api/hooks/use-fleet';
import { useSession } from '@/shared/api/hooks/use-session';
import { OPEN_PORTALS } from '@/shared/lib/login-mode';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { OpenRow } from '@/shared/ui/OpenRow';
import { Select } from '@/shared/ui/Select';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TextField } from '@/shared/ui/TextField';
import { toast } from '@/shared/ui/toast-store';
import { admin } from '../admin-strings';

const t = admin.users;
const empty: NewUser = { name: '', phone: '', password: '', role: 'driver', hospitalId: 'h1' };

function NewAccount() {
  const create = useCreateUser();
  const hospitals = useHospitals();
  const [form, setForm] = useState<NewUser>(empty);
  const set = (key: keyof NewUser) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });
  const password = OPEN_PORTALS ? crypto.randomUUID() : form.password;
  const ready = form.name.trim() && /^\d{10}$/.test(form.phone) && password.length >= 8;
  return (
    <form
      className="grid content-start gap-3 rounded-[14px] bg-wash p-5"
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate({ ...form, password }, {
          onSuccess: () => {
            toast(t.created);
            setForm(empty);
          },
        });
      }}
    >
      <h2 className="title text-[1.375rem]">{t.create}</h2>
      <TextField label={t.name} value={form.name} maxLength={80} onChange={set('name')} />
      <TextField
        label={t.phone}
        value={form.phone}
        inputMode="numeric"
        maxLength={10}
        onChange={set('phone')}
      />
      {!OPEN_PORTALS && (
        <TextField
          label={t.password}
          value={form.password}
          type="password"
          autoComplete="new-password"
          onChange={set('password')}
        />
      )}
      <Select
        label={t.roleLabel}
        value={form.role}
        onChange={set('role')}
        options={Role.options.filter((r) => r !== 'patient').map((r) => ({ value: r, label: t.role[r] }))}
      />
      {form.role === 'hospital' && (
        <Select
          label={t.hospital}
          value={form.hospitalId}
          onChange={set('hospitalId')}
          options={(hospitals.data ?? []).map((h) => ({ value: h.id, label: h.name }))}
        />
      )}
      <Button
        type="submit"
        look="ink"
        disabledReason={ready ? undefined : OPEN_PORTALS ? t.fillOpen : t.fill}
        loading={create.isPending}
        error={create.error?.message}
      >
        {t.submit}
      </Button>
    </form>
  );
}

export function Users() {
  const me = useSession((s) => s.user?.id);
  const [q, setQ] = useState('');
  const users = useUsers(q);
  const active = useSetActive();
  const [asked, setAsked] = useState('');
  const turn = (id: string, on: boolean) => {
    setAsked('');
    active.mutate({ id, active: on }, { onError: (e) => toast(e.message) });
  };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <section className="min-w-0">
        <TextField label={t.search} type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        {users.error && <ErrorState message={users.error.message} onRetry={() => void users.refetch()} />}
        {!users.data && !users.error && <Skeleton lines={5} />}
        {users.data?.length === 0 && <EmptyState title={t.none} />}
        <ul className="m-0 mt-3 list-none p-0">
          {users.data?.map((u) => (
            <OpenRow
              key={u.id}
              head={
                <>
                  <b className="block break-words">{u.name}</b>
                  <span className="text-sm text-soft">
                    {t.role[u.role]}, {u.phone}
                    {!u.active && `. ${t.off}`}
                  </span>
                </>
              }
            >
              {u.id === me ? (
                <p className="text-sm text-soft">{t.own}</p>
              ) : asked === u.id ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="font-semibold">{t.sure(u.name)}</p>
                  <Button look="ink" onClick={() => turn(u.id, false)}>
                    {t.yes}
                  </Button>
                  <Button look="plain" onClick={() => setAsked('')}>
                    {t.keep}
                  </Button>
                </div>
              ) : (
                <Button
                  look="plain"
                  aria-label={u.active ? t.switchOff(u.name) : t.switchOn(u.name)}
                  onClick={() => (u.active ? setAsked(u.id) : turn(u.id, true))}
                >
                  {u.active ? t.offShort : t.onShort}
                </Button>
              )}
            </OpenRow>
          ))}
        </ul>
      </section>
      <NewAccount />
    </div>
  );
}
