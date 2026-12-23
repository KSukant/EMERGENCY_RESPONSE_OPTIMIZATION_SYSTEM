import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cx } from '@/shared/lib/cx';
import { EmergencyFooter } from './EmergencyFooter';
import { ui } from './strings';

type Props = {
  title?: string;
  back?: string;
  action?: ReactNode;
  children: ReactNode;
  /** map screens fill the height exactly and have no padding */
  flush?: boolean;
};

/** The phone-width column every patient and driver screen sits in. */
export function PageShell({ title, back, action, children, flush }: Props) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col border-line bg-page min-[431px]:border-x-[1.5px]">
      <header className="flex min-h-14 items-center gap-3 border-b-[1.5px] border-line px-4">
        {back ? (
          <Link to={back} aria-label={ui.back} className="-ml-2 grid size-11 place-items-center rounded-full">
            <ArrowLeft size={22} aria-hidden />
          </Link>
        ) : (
          <b className="text-xl font-extrabold [font-stretch:125%]">{ui.mark}</b>
        )}
        <span className="ml-auto flex items-center gap-2">{action}</span>
      </header>
      <main className={cx('flex min-h-0 flex-1 flex-col', !flush && 'gap-5 p-5')}>
        {title && <h1 className={cx('title text-[1.75rem]', flush && 'px-5 pt-4')}>{title}</h1>}
        {children}
      </main>
      <EmergencyFooter className="border-t-[1.5px] border-line px-5 py-3" />
    </div>
  );
}
