import { useState } from 'react';
import { Speciality, type Hospital } from '@/shared/api/contract';
import { useAccepting, useDoctorDuty } from '@/shared/api/hooks/use-hospital';
import { clock } from '@/shared/lib/time';
import { Button } from '@/shared/ui/Button';
import { Select } from '@/shared/ui/Select';
import { Sheet } from '@/shared/ui/Sheet';
import { StatusStrip } from '@/shared/ui/StatusStrip';
import { toast } from '@/shared/ui/toast-store';
import { Toggle } from '@/shared/ui/Toggle';
import { hospital as t } from '../strings';

/** Doctors on duty, and the switch that stops new patients. */
export function Staffing({ h }: { h: Hospital }) {
  const duty = useDoctorDuty();
  const accepting = useAccepting();
  const [stopping, setStopping] = useState(false);
  const [reason, setReason] = useState(t.stopReasons[0]);
  const [length, setLength] = useState(String(t.durations[0].minutes));
  const failed = (e: Error) => toast(e.message);

  return (
    <div className="grid gap-3">
      <h2 className="text-lg font-semibold text-soft">{t.doctors}</h2>
      <div className="grid gap-x-7 border-y-[1.5px] border-line sm:grid-cols-2">
        {Speciality.options.map((s) => (
          <Toggle
            key={s}
            label={t.doctor(t.speciality[s], h.doctors[s])}
            checked={h.specialists[s]}
            onChange={(onDuty) => duty.mutate({ speciality: s, onDuty }, { onError: failed })}
          />
        ))}
        <Toggle
          label={t.taking}
          checked={h.accepting}
          onChange={(on) =>
            on ? accepting.mutate({ accepting: true }, { onError: failed }) : setStopping(true)
          }
        />
      </div>
      {!h.accepting && h.acceptingAgainAt && (
        <StatusStrip tone="notice">{t.stopped(clock(h.acceptingAgainAt), h.stopReason)}</StatusStrip>
      )}
      <Sheet open={stopping} title={t.stopTitle} onClose={() => setStopping(false)}>
        <div className="grid gap-3">
          <Select
            label={t.stopReason}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            options={t.stopReasons.map((r) => ({ value: r, label: r }))}
          />
          <Select
            label={t.stopFor}
            value={length}
            onChange={(e) => setLength(e.target.value)}
            options={t.durations.map((d) => ({ value: String(d.minutes), label: d.label }))}
          />
          <Button
            look="ink"
            onClick={() => {
              const until = Date.now() + Number(length) * 60_000;
              accepting.mutate({ accepting: false, reason, until }, { onError: failed });
              setStopping(false);
            }}
          >
            {t.stop}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
