import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import { EmergencyFooter } from './EmergencyFooter';
import { LeaveButton } from './LeaveButton';
import { LogoLink } from './LogoLink';

/** The wide frame for hospital and control room screens. */
type Props = {
  title: string;
  children: ReactNode;
  /** links and switches beside "Portals" */
  /** the colour of the top bar, the one the front page door opens into */
  tone: 'band-ready' | 'band-navy';
  action?: ReactNode;
  /** the screen lays out its own panels edge to edge */
  flush?: boolean;
  /** from this width the page itself never scrolls, only its parts */
  fit?: 'min-[900px]:h-dvh' | 'min-[1001px]:h-dvh';
};

export function DeskShell({ title, children, action, flush, fit, tone }: Props) {
  return (
    <div className={cx('flex min-h-dvh flex-col', fit)}>
      <header className={cx('band door-land flex min-h-15 flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2', tone)}>
        <LogoLink />
        <h1 className="wide text-lg font-semibold break-words">{title}</h1>
        <span className="ml-auto flex flex-wrap items-center gap-4">
          {action}
          <LeaveButton />
        </span>
      </header>
      <main
        className={cx('flex-1', flush ? 'relative flex min-h-0 flex-col' : 'grid content-start gap-5 p-5')}
      >
        {children}
      </main>
      <EmergencyFooter className="border-t-[1.5px] border-line px-5 py-3" />
    </div>
  );
}
