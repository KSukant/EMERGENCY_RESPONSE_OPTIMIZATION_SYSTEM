import type { ReactNode } from 'react';

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid content-center justify-items-start rounded-[14px] bg-wash p-6 min-[900px]:min-h-[calc(100dvh-19rem)] min-[900px]:p-10">
      <h2 className="title text-[2rem]">{title}</h2>
      {children && <div className="mt-1 text-soft">{children}</div>}
    </div>
  );
}
