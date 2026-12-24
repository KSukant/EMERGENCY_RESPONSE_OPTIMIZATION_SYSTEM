import { Phone } from 'lucide-react';
import { ui } from './strings';

/** Large emergency call link, used whenever EROS itself cannot send help. */
export const Call108 = () => (
  <a
    href="tel:108"
    className="flex min-h-18 w-full items-center justify-center gap-3 rounded-[14px] bg-need-fill text-[1.375rem] font-extrabold text-on-need"
  >
    <Phone size={28} aria-hidden />
    {ui.call108}
  </a>
);
