import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useCase } from '@/shared/api/hooks/use-cases';
import { useCompare, useControlBoard } from '@/shared/api/hooks/use-control';
import { useNotices } from '@/shared/api/hooks/use-events';
import { useSession } from '@/shared/api/hooks/use-session';
import { useNight } from '@/shared/lib/use-night';
import { MapView } from '@/shared/map/MapView';
import { DeskShell } from '@/shared/ui/DeskShell';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { toast } from '@/shared/ui/toast-store';
import { Alerts } from '../components/Alerts';
import { CaseDetails } from '../components/CaseDetails';
import { CaseList } from '../components/CaseList';
import type { Change } from '../components/ChangeSheet';
import { ComparePanel, type Way } from '../components/ComparePanel';
import { controlScene } from '../hooks/scene';
import { control as t } from '../strings';

const pane =
  'overflow-auto rounded-[14px] border-[1.5px] border-line bg-page/95 px-4 py-3.5 min-[1101px]:absolute';

export default function ControlHomePage() {
  useNight();
  const isAdmin = useSession((s) => s.user?.isAdmin);
  const { data: board, error, refetch } = useControlBoard();
  const [selected, setSelected] = useState<string | null>(null);
  const [change, setChange] = useState<Change | null>(null);
  const [way, setWay] = useState<Way>('eros');
  const [example, setExample] = useState(false);
  const compare = useCompare(example);
  const detail = useCase(selected);
  const alerts = useNotices((s) => s.alerts);
  useEffect(() => {
    if (alerts) toast(t.newAlert);
  }, [alerts]);

  const open = (id: string | null, next: Change | null = null) => {
    setSelected(id);
    setChange(next);
    if (!id) document.querySelector<HTMLButtonElement>(`[data-case="${selected}"]`)?.focus();
  };
  useEffect(() => {
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && !change && setSelected(null);
    addEventListener('keydown', escape);
    return () => removeEventListener('keydown', escape);
  }, [change]);

  const comparing =
    compare.data && compare.data.example === example && compare.data.patients.length >= 2
      ? { data: compare.data, way }
      : null;
  // live lines are drawn while no single case is open
  const map = board && controlScene(board, detail.data, example || !selected ? comparing : null);
  // on a wide screen the panels lie over the map
  const inset = matchMedia('(min-width: 1101px)').matches
    ? { left: 340, right: selected ? 390 : 20, bottom: 140 }
    : undefined;
  const flagged = new Set(board?.alerts.flatMap((a) => (a.caseId ? [a.caseId] : [])));
  const numbers = new Map(board?.ambulances.map((a) => [a.id, a.number]));

  return (
    <DeskShell
      flush
      title={t.title}
      action={
        isAdmin && (
          <Link to="/control/admin" className="inline-flex min-h-11 items-center font-semibold underline">
            {t.admin}
          </Link>
        )
      }
    >
      {error && <ErrorState message={error.message} onRetry={() => void refetch()} />}
      {!board && !error && <Skeleton lines={5} />}
      {board && map && (
        <>
          <dl className="m-0 flex flex-wrap gap-x-10 gap-y-2 border-b-[1.5px] border-line px-6 py-2">
            {(
              [
                [t.totals.ambulances, board.totals.freeAmbulances],
                [t.totals.beds, board.totals.freeBeds],
                [t.totals.cases, board.totals.openCases],
                [t.totals.wait, t.totals.min(board.totals.longestWait)],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex items-baseline gap-2">
                <dd className="wide m-0 text-2xl font-extrabold">{value}</dd>
                <dt className="text-sm text-soft">{label}</dt>
              </div>
            ))}
          </dl>
          <div className="relative flex flex-col gap-3 max-[1100px]:p-3 min-[1101px]:min-h-[560px] min-[1101px]:flex-1">
            <MapView
              className="h-[46vh] min-h-75 min-[1101px]:absolute! min-[1101px]:inset-0 min-[1101px]:h-auto"
              still={!!inset && !!selected}
              label={t.mapLabel}
              facts={[...board.cases.map((c) => c.address), ...board.hospitals.map((h) => h.name)]}
              scene={map.scene}
              camera={{ ...map.camera, inset }}
            />
            <div className={`${pane} top-4 bottom-4 left-4 flex flex-col min-[1101px]:w-80`}>
              <Alerts board={board} onOpen={(id, kind) => open(id, kind ?? null)} />
              <h2 className="mt-1 flex justify-between font-semibold">{t.cases}</h2>
              <p className="sr-only">{t.keys}</p>
              {board.cases.length === 0 ? (
                <EmptyState title={t.none}>{t.noneBody}</EmptyState>
              ) : (
                <CaseList
                  cases={board.cases}
                  numbers={numbers}
                  flagged={flagged}
                  selected={selected}
                  onSelect={(id) => open(id)}
                />
              )}
            </div>
            {selected && (
              <div className={`${pane} top-4 right-4 bottom-4 min-[1101px]:w-90`}>
                <CaseDetails
                  key={selected}
                  id={selected}
                  change={change}
                  onChange={setChange}
                  onClose={() => open(null)}
                />
              </div>
            )}
            <div
              className={`${pane} bottom-4 left-88 ${selected ? 'right-98' : 'right-4'} min-[1101px]:max-w-180`}
            >
              <ComparePanel
                data={compare.data}
                way={way}
                onWay={setWay}
                example={example}
                onExample={(on) => {
                  setExample(on);
                  if (on) setSelected(null);
                }}
              />
            </div>
          </div>
        </>
      )}
    </DeskShell>
  );
}
