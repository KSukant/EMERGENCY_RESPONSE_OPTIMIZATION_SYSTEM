import type { ControlBoard } from '@/shared/api/contract-desk';
import { useAlertDone } from '@/shared/api/hooks/use-control';
import { useCase } from '@/shared/api/hooks/use-cases';
import { Button } from '@/shared/ui/Button';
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
  return (
    <li className="grid gap-1.5 border-t-[1.5px] border-line py-2.5">
      <b className="leading-tight break-words">{t.alert[alert.kind]}</b>
      <span className="text-sm break-words text-soft">{who}</span>
      <span className="text-sm font-semibold">{alert.nextAction}</span>
      <div className="flex flex-wrap gap-2">
        {alert.kind === 'driver_offline' && driver && (
          <a className={link} href={`tel:${driver}`}>
            {t.callDriver}
          </a>
        )}
        {calls && caller && (
          <a className={link} href={`tel:${caller}`}>
            {t.callCaller}
          </a>
        )}
        {c && (
          <button
            type="button"
            className={link}
            onClick={() => onOpen(c.id, chooses ? 'hospital' : undefined)}
          >
            {chooses ? t.chooseHospital : t.openCase}
          </button>
        )}
        <Button
          look="plain"
          className="min-h-11!"
          aria-label={t.doneFor(t.alert[alert.kind])}
          onClick={() => done.mutate(alert.id, { onError: (e) => toast(e.message) })}
        >
          {t.done}
        </Button>
      </div>
    </li>
  );
}

export function Alerts({ board, onOpen }: Props) {
  if (!board.alerts.length) return null;
  return (
    <section aria-label={t.alerts} className="mb-3 max-h-[45%] shrink-0 overflow-auto" tabIndex={0}>
      <h2 className="flex justify-between font-semibold">
        {t.alerts} <span className="font-normal text-soft">{board.alerts.length}</span>
      </h2>
      <ul className="m-0 list-none p-0">
        {board.alerts.map((alert) => (
          <AlertCard key={alert.id} alert={alert} board={board} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}
