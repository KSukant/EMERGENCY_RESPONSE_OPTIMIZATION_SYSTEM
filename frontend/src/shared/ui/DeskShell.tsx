import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useLogout } from '@/shared/api/hooks/use-session';
import { Button } from './Button';
import { EmergencyFooter } from './EmergencyFooter';
import { ui } from './strings';

/** The wide frame for hospital and control room screens. */
export function DeskShell({ title, children }: { title: string; children: ReactNode }) {
  const logout = useLogout();
  const navigate = useNavigate();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex min-h-15 flex-wrap items-center gap-x-6 gap-y-2 border-b-[1.5px] border-line px-6 py-2">
        <b className="text-xl font-extrabold [font-stretch:125%]">{ui.mark}</b>
        <h1 className="wide text-lg font-semibold break-words">{title}</h1>
        <span className="ml-auto">
          <Button onClick={() => void logout().then(() => navigate('/'))}>{ui.logout}</Button>
        </span>
      </header>
      <main className="grid flex-1 content-start gap-8 p-6 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)]">
        {children}
      </main>
      <EmergencyFooter className="border-t-[1.5px] border-line px-6 py-3" />
    </div>
  );
}
