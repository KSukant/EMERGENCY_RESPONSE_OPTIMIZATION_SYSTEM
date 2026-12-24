import { Link } from 'react-router';
import { ui } from './strings';

export const LogoLink = () => (
  <Link
    to="/"
    viewTransition
    aria-label={ui.home}
    className="inline-flex min-h-11 items-center text-[1.375rem] font-extrabold [font-stretch:125%]"
  >
    {ui.mark}
  </Link>
);
