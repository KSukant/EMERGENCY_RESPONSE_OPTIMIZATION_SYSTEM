import { useEffect, useState } from 'react';
import type { CaseDetail } from '@/shared/api/contract';
import { caseMap } from '@/shared/lib/case-view';
import { etaSeconds, metresBetween, NEAR_METRES } from '@/shared/lib/path';
import { clock, minutes } from '@/shared/lib/time';
import { useMedia } from '@/shared/lib/use-media';
import { useNow } from '@/shared/lib/use-now';
import { MapView } from '@/shared/map/MapView';
import { Roll } from '@/shared/ui/Roll';
import { BigActionButton } from '@/shared/ui/BigActionButton';
import { Button } from '@/shared/ui/Button';
import { StatusStrip } from '@/shared/ui/StatusStrip';
import { TimeNumber } from '@/shared/ui/TimeNumber';
import { ui } from '@/shared/ui/strings';
import { toast } from '@/shared/ui/toast-store';
import { useActions, withWaiting } from '../hooks/use-actions';
import type { Presence } from '../hooks/use-presence';
import { driver } from '../strings';
import { CrewForm } from './CrewForm';
import { GpsNote } from './GpsNote';
import { ProblemSheet } from './ProblemSheet';
import { TurnBox } from './TurnBox';

const t = driver.drive;

export function Driving({ c: server, presence }: { c: CaseDetail; presence: Presence }) {
  const { act, waiting } = useActions();
  const c = withWaiting(server, waiting);
  const now = useNow();
  const wide = useMedia('(min-width: 900px)');
  const [problem, setProblem] = useState(false);
  const [askedFar, setAskedFar] = useState('');
  const hospital = c.hospital?.name ?? '';
  const state = c.state;
  const step =
    state === 'to_patient'
      ? 'reached'
      : state === 'with_patient'
        ? 'picked'
        : state === 'to_hospital'
          ? 'arrived'
          : null;
  const leg = state === 'to_patient' ? c.legToPatient : state === 'to_hospital' ? c.legToHospital : null;
  const target =
    state === 'to_patient' ? c.position : state === 'to_hospital' ? c.hospital?.position : undefined;
  const away = target && c.ambulance ? Math.round(metresBetween(c.ambulance.position, target)) : 0;
  // "Patient is in" happens where the driver already is, so only arrivals are checked.
  const far = away > NEAR_METRES && step !== 'picked';
  const sent = state === 'to_patient' ? c.etaToPatient : c.etaToHospital;
  const eta = minutes(sent !== null && leg ? etaSeconds(leg, now) : (sent ?? 0));
  const map = caseMap(c);
  const gate = c.hospital?.gate ?? '';
  const end = leg?.points.at(-1);
  // the route ends on the street, so either that point or the pin itself counts as arriving
  const near =
    !!step &&
    step !== 'picked' &&
    !!c.ambulance &&
    !!target &&
    Math.min(...[target, end ?? target].map((p) => metresBetween(c.ambulance!.position, p))) <= 40;
  useEffect(() => {
    if (near && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(200);
  }, [near]);

  const turn = leg && (
    <TurnBox
      inPanel={wide}
      leg={leg}
      now={now}
      ahead={state === 'to_patient' ? driver.turn.toPatient : driver.turn.toHospital(gate)}
    />
  );
  // the step is still waiting to be sent when the server has no time for it yet
  const driving = state === 'to_patient' || (state === 'to_hospital' && c.etaToHospital !== null);
  const title =
    state === 'to_patient'
      ? eta
        ? ui.toPatient(eta)
        : t.atPatient
      : state === 'with_patient'
        ? t.withPatient
        : state === 'to_hospital'
          ? !driving
            ? t.headingTo(hospital)
            : eta
              ? `${eta} ${t.min} ${t.toGate(gate, hospital)}`
              : t.atHospital(gate)
          : t.waiting;
  const detail =
    state === 'to_patient'
      ? [ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age), c.address, c.landmark]
          .filter(Boolean)
          .join('. ')
      : state === 'with_patient'
        ? t.vitalsHint
        : [c.bedName, c.doctorName, hospital].filter(Boolean).join(', ');
  const ready = c.prep.bed && c.prep.doctor;
  const strip = !c.hospital
    ? t.noHospital
    : ready
      ? t.ready
      : c.prep.bed
        ? t.held(c.doctorName)
        : t.asking(hospital);
  const changed = c.hospitalChange && !c.hospitalChange.confirmed ? c.hospitalChange : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {changed && (
        <div role="alert" className="grid gap-2 bg-ink p-4 text-page">
          <b className="title text-[1.375rem]">{driver.change.title(changed.name)}</b>
          <span>{driver.change.detail(changed.reason, clock(changed.at))}</span>
          <button
            type="button"
            onClick={() => act({ kind: 'status', caseId: c.id, step: 'confirm_hospital' })}
            className="h-13 rounded-[10px] bg-page font-bold text-ink"
          >
            {driver.change.confirm}
          </button>
        </div>
      )}
      <div className="land-split flex min-h-0 flex-1 flex-col min-[900px]:flex-row">
      <div className="relative flex min-h-48 flex-1 flex-col">
        <MapView
          className="flex-1"
          label={driver.mapLabel}
          facts={[title, detail, strip]}
          camera={
            c.ambulance ? { follow: c.ambulance.id, headingUp: true, zoom: 19, anchorY: 0.7 } : map.camera
          }
          scene={{ ...map.scene, pin: state === 'to_patient' ? c.position : null }}
        />
        {!wide && turn}
      </div>
      <div className="land-panel duty-panel flex flex-col gap-3 px-5 pt-3 pb-4">
        {wide && turn}
        <div>
          {driving && eta > 0 ? (
            <h1 aria-label={title}>
              <TimeNumber
                small={!wide}
                huge
                value={eta}
                unit={t.min}
                caption={state === 'to_patient' ? t.toPatient : t.toGate(gate, hospital)}
              />
            </h1>
          ) : (
            <h1 className="title text-[1.375rem]">{title}</h1>
          )}
          <p className="mt-1 text-[0.9375rem] break-words text-soft">{detail}</p>
        </div>
        {(state === 'with_patient' || state === 'to_hospital') && (
          <CrewForm
            report={c.crewReport}
            onSend={(report) => act({ kind: 'crew-report', caseId: c.id, report })}
          />
        )}
        <GpsNote presence={presence} />
        {!presence.awake && <p className="text-sm font-semibold">{driver.noWakeLock}</p>}
        <StatusStrip tone={ready ? 'ready' : 'wait'}>{strip}</StatusStrip>
        <div className="keep-low mt-auto grid gap-2">
        {far && askedFar === step && (
          <p role="alert" className="text-sm font-semibold">
            {t.far(away)}
          </p>
        )}
        {step && (
          <BigActionButton
            className={near ? 'ring-once' : undefined}
            onClick={() => {
              // warn once, never block
              if (far && askedFar !== step) return setAskedFar(step);
              act({ kind: 'status', caseId: c.id, step });
              if (step !== 'arrived')
                toast(t.done[step], 5000, {
                  label: ui.undo,
                  run: () => act({ kind: 'status', caseId: c.id, step: 'undo' }),
                });
            }}
          >
            <Roll>{t.next[state as keyof typeof t.next]}</Roll>
          </BigActionButton>
        )}
        <div className="grid grid-cols-2 gap-3">
          {c.callerPhone ? (
            <a
              href={`tel:${c.callerPhone}`}
              className="flex min-h-13 items-center justify-center rounded-[10px] border-[1.5px] border-field font-bold"
            >
              {t.callCaller}
            </a>
          ) : (
            <span />
          )}
          <Button
            onClick={() => setProblem(true)}
            disabledReason={state === 'handed_over' ? t.problemLate : undefined}
          >
            {t.problem}
          </Button>
        </div>
        </div>
      </div>
      </div>
      <ProblemSheet
        c={c}
        open={problem}
        onClose={() => setProblem(false)}
        onSend={(problem, callAttempted, callAnswered) =>
          act({ kind: 'problem', caseId: c.id, problem, callAttempted, callAnswered })
        }
      />
    </div>
  );
}
