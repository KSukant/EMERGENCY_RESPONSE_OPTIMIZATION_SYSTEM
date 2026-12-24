import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { ControlBoard } from '@/shared/api/contract-desk';
import { useAlertDone } from '@/shared/api/hooks/use-control';
import { useCase } from '@/shared/api/hooks/use-cases';
import { cx } from '@/shared/lib/cx';
import { useFlip } from '@/shared/lib/use-flip';
import { ui } from '@/shared/ui/strings';
import { toast } from '@/shared/ui/toast-store';
import { control as t } from '../strings';

type Props = {
  board: ControlBoard;
  onOpen: (caseId: string, change?: 'hospital') => void;
};

const link =
  'inline-flex min-h-11 items-center justify-center rounded-[10px] border-[1.5px] border-field px-3 font-bold';

function AlertCard({ alert, board, onOpen }: Props & { alert: ControlBoard['alerts'][number] }) {
  const done = useAlertDone();
  const c = board.cases.find((x) => x.id === alert.caseId);
  const detail = useCase(alert.kind === 'driver_offline' || !c ? null : c.id);
  const driver = board.ambulances.find((a) => a.id === c?.ambulanceId)?.driverPhone;
  const caller = detail.data?.callerPhone;
  const who = c
    ? ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age)
    : (board.hospitals.find((h) => h.id === alert.hospitalId)?.name ?? '');
  const chooses = alert.kind === 'all_declined' || alert.kind === 'doctor_off';
  const calls = ['no_ambulance', 'guest_unverified', 'second_warning', 'wrong_place'].includes(alert.kind);
  const solve =
    alert.kind === 'driver_offline' && driver
      ? { href: `tel:${driver}`, label: t.callDriver }
      : calls && caller
        ? { href: `tel:${caller}`, label: t.callCaller }
        : null;
  const finish = () => done.mutate(alert.id, { onError: (e) => toast(e.message) });
  return (
    <li data-flip={alert.id} className="grid gap-1 border-t-[1.5px] border-line py-2">
      <b className="leading-tight break-words">{t.alert[alert.kind]}</b>
      <span className="text-sm break-words text-soft">{who}</span>
      <span className="text-sm font-semibold">{alert.nextAction}</span>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {solve ? (
          <a className={link} href={solve.href}>
            {solve.label}
          </a>
        ) : (
          <button
            type="button"
            className={link}
            onClick={c ? () => onOpen(c.id, chooses ? 'hospital' : undefined) : finish}
          >
            {!c ? t.done : chooses ? t.chooseHospital : t.openCase}
          </button>
        )}
        {(solve || c) && (
          <button
            type="button"
            className="min-h-11 text-sm underline"
            aria-label={t.doneFor(t.alert[alert.kind])}
            onClick={finish}
          >
            {t.done}
          </button>
        )}
      </div>
    </li>
  );
}

/** One line with a count; the alerts themselves open below it. */
export function Alerts({ board, onOpen }: Props) {
  const [open, setOpen] = useState(false);
  const list = useFlip<HTMLUListElement>(board.alerts.map((a) => a.id).join());
  const count = board.alerts.length;
  if (!count) return null;
  return (
    <section>
      <button
        key={count}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="arrive flex min-h-11 w-full items-center justify-between gap-3 rounded-[10px] border-[1.5px] border-need px-3 font-bold"
      >
        {t.alerts(count)}
        <ChevronRight
          size={20}
          className={cx('transition-transform duration-200', open && 'rotate-90')}
          aria-hidden
        />
      </button>
      <div className="fold" data-open={open || undefined}>
        <div>
          <ul ref={list} className="m-0 list-none p-0">
            {board.alerts.map((alert) => (
              <AlertCard key={alert.id} alert={alert} board={board} onOpen={onOpen} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
