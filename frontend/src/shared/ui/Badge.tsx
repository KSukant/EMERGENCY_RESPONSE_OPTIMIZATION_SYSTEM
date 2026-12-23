import { ShieldAlert, ShieldCheck, User } from 'lucide-react';
import type { BadgeKind } from '@/shared/api/contract';
import { cx } from '@/shared/lib/cx';
import { ui } from './strings';

const looks: Record<BadgeKind, { Icon: typeof User; box: string }> = {
  new: { Icon: User, box: 'bg-wash text-ink' },
  trusted: { Icon: ShieldCheck, box: 'bg-wash text-ink' },
  warning: { Icon: ShieldAlert, box: 'border-[1.5px] border-ink text-ink' },
  red: { Icon: ShieldAlert, box: 'bg-ink text-page' },
};

export function Badge({ kind }: { kind: BadgeKind }) {
  const { Icon, box } = looks[kind];
  return (
    <span
      className={cx('inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-semibold', box)}
    >
      <Icon size={16} aria-hidden />
      {ui.badge[kind]}
    </span>
  );
}
