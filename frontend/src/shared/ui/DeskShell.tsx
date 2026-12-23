import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useLogout } from '@/shared/api/hooks/use-session';
import { cx } from '@/shared/lib/cx';
import { Button } from './Button';
import { EmergencyFooter } from './EmergencyFooter';
import { ui } from './strings';

/** The wide frame for hospital and control room screens. */
type Props = {
  title: string;
  children: ReactNode;
  /** links and switches beside "Log out" */
  action?: ReactNode;
  /** the screen lays out its own panels edge to edge */
  flush?: boolean;
};

export function DeskShell({ title, children, action, flush }: Props) {
  const logout = useLogout();
  const navigate = useNavigate();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex min-h-15 flex-wrap items-center gap-x-6 gap-y-2 border-b-[1.5px] border-line px-6 py-2">
        <b className="text-xl font-extrabold [font-stretch:125%]">{ui.mark}</b>
        <h1 className="wide text-lg font-semibold break-words">{title}</h1>
        <span className="ml-auto flex flex-wrap items-center gap-4">
          {action}
          <Button onClick={() => void logout().then(() => navigate('/'))}>{ui.logout}</Button>
        </span>
      </header>
      <main
        className={cx('flex-1', flush ? 'relative flex min-h-0 flex-col' : 'grid content-start gap-6 p-6')}
      >
        {children}
      </main>
      <EmergencyFooter className="border-t-[1.5px] border-line px-6 py-3" />
    </div>
  );
}
