import type { ReactNode } from 'react';

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-t-[1.5px] border-line py-5">
      <h2 className="wide text-lg font-semibold">{title}</h2>
      {children && <div className="mt-1 text-soft">{children}</div>}
    </div>
  );
}
