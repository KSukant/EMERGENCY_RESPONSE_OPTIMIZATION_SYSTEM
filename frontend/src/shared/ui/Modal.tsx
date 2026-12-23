import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cx } from '@/shared/lib/cx';
import { IconButton } from './IconButton';
import { ui } from './strings';

export type ModalProps = { open: boolean; title: string; onClose: () => void; children: ReactNode };

/** Native dialog: it traps focus, closes on Escape and gives focus back. */
export function Modal({ open, title, onClose, children, placement }: ModalProps & { placement: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cx(
        'max-h-[90dvh] overflow-auto border-[1.5px] border-line bg-page p-0 text-ink backdrop:bg-scrim',
        placement,
      )}
    >
      {open && (
        <div className="p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <h2 id={id} className="title text-[1.375rem]">
              {title}
            </h2>
            <IconButton label={ui.close} onClick={onClose}>
              <X size={20} aria-hidden />
            </IconButton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
