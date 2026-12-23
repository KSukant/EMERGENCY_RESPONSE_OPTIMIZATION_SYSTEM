export const inputClass =
  '[&[type=file]]:pt-2.5 h-12 w-full rounded-lg border-[1.5px] border-field bg-transparent px-3.5 text-base text-ink ' +
  'focus:border-move focus:outline-3 focus:outline-move/25 aria-[invalid=true]:border-2 aria-[invalid=true]:border-ink ' +
  'disabled:opacity-55';

export const describedBy = (id: string, hint: unknown, error: unknown) =>
  [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].join(' ').trim() || undefined;
