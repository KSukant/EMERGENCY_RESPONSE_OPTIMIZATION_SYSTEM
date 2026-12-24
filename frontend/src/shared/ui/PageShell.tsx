import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cx } from '@/shared/lib/cx';
import { EmergencyFooter } from './EmergencyFooter';
import { LeaveButton } from './LeaveButton';
import { LogoLink } from './LogoLink';
import { ui } from './strings';

type Props = {
  title?: string;
  /** the page title inside the top bar, for map screens that need the height */
  heading?: string;
  back?: string;
  action?: ReactNode;
  children: ReactNode;
  /** map screens fill the height exactly and have no padding */
  flush?: boolean;
  /** on a wide screen the first child (the map) fills the left and the second is a side panel */
  split?: boolean;
  /** a phone lying in a holder: the first child (the map) on the left, the panel on the right */
  land?: boolean;
  /** the colour of the top bar, the one the front page door opens into */
  tone?: 'band-move';
};

/** The frame of patient and driver screens: a column on a phone, the whole window on a laptop. */
export function PageShell({ title, heading, back, action, children, flush, split, land, tone }: Props) {
  return (
    <div
      className={cx(
        'mx-auto flex min-h-dvh w-full overflow-y-clip flex-col border-line bg-page',
        'max-w-[430px] min-[431px]:max-[899px]:border-x-[1.5px] min-[900px]:max-w-none',
        split && 'min-[900px]:h-dvh',
        land && 'land',
      )}
    >
      <header
        className={cx(
          'flex min-h-14 flex-wrap items-center gap-x-3 px-4 min-[900px]:px-6',
          tone ? cx('band door-land py-1', tone) : 'border-b-[1.5px] border-line',
        )}
      >
        {back && (
          <Link
            to={back}
            viewTransition
            aria-label={ui.back}
            className="-ml-2 grid size-11 place-items-center rounded-full"
          >
            <ArrowLeft size={22} aria-hidden />
          </Link>
        )}
        <LogoLink />
        {heading && <h1 className="wide text-lg font-bold">{heading}</h1>}
        <span className="ml-auto flex items-center gap-3">
          {action}
          <LeaveButton />
        </span>
      </header>
      <main
        className={cx(
          'flex min-h-0 flex-1 flex-col',
          !flush && 'gap-5 p-5',
          split && 'split min-[900px]:flex-row',
        )}
      >
        {title && <h1 className={cx('title text-[1.75rem]', flush && 'px-5 pt-4')}>{title}</h1>}
        {children}
      </main>
      <EmergencyFooter className="border-t-[1.5px] border-line px-5 py-3" />
    </div>
  );
}
