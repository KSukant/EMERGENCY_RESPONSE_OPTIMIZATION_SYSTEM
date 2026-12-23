import { Check, Clock, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';

const looks = {
  ready: { box: 'bg-readybg text-ready', Icon: Check },
  wait: { box: 'bg-wash text-soft', Icon: Clock },
  notice: { box: 'bg-ink text-page', Icon: TriangleAlert },
};

export function StatusStrip({ tone, children }: { tone: keyof typeof looks; children: ReactNode }) {
  const { box, Icon } = looks[tone];
  return (
    <div
      className={cx(
        'flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[0.9375rem] leading-tight font-semibold',
        box,
      )}
    >
      <Icon size={20} strokeWidth={2.6} className="shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}
