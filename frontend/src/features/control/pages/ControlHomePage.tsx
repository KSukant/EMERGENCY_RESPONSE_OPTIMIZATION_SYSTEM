import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useCase } from '@/shared/api/hooks/use-cases';
import { useCompare, useControlBoard } from '@/shared/api/hooks/use-control';
import { useNotices } from '@/shared/api/hooks/use-events';
import { useSession } from '@/shared/api/hooks/use-session';
import { cx } from '@/shared/lib/cx';
import { useKeys } from '@/shared/lib/use-keys';
import { useMedia } from '@/shared/lib/use-media';
import { useNight } from '@/shared/lib/use-night';
import { useTab } from '@/shared/lib/use-tab';
import { MapView } from '@/shared/map/MapView';
import { Chip } from '@/shared/ui/Chip';
import { DeskShell } from '@/shared/ui/DeskShell';
import { ErrorState } from '@/shared/ui/ErrorState';
import { KeyList } from '@/shared/ui/KeyList';
import { Roll } from '@/shared/ui/Roll';
import { Skeleton } from '@/shared/ui/Skeleton';
import { toast } from '@/shared/ui/toast-store';
import { Alerts } from '../components/Alerts';
import { CaseDetails } from '../components/CaseDetails';
import { CaseList } from '../components/CaseList';
import type { Change } from '../components/ChangeSheet';
import { ComparePanel, type Way } from '../components/ComparePanel';
import { FleetList } from '../components/FleetList';
import { Search, type Found } from '../components/Search';
import { controlScene } from '../hooks/scene';
import { control as t } from '../strings';

export default function ControlHomePage() {
  useNight();
  const isAdmin = useSession((s) => s.user?.isAdmin);
  const { data: board, error, refetch } = useControlBoard();
  const [selected, setSelected] = useState<string | null>(null);
  const [change, setChange] = useState<Change | null>(null);
  const [way, setWay] = useState<Way>('eros');
  const [example, setExample] = useState(false);
  const [tab, setTab] = useState<'list' | 'map'>('list');
  const [spot, setSpot] = useState<Found | null>(null);
  const compare = useCompare(example);
  const detail = useCase(selected);
  const news = useNotices((s) => s.alerts);
  useEffect(() => {
    if (news) toast(t.newAlert);
  }, [news]);
  const waiting = board?.alerts.length ?? 0;
  useTab(waiting ? `(${waiting}) ${t.title}` : t.title, waiting > 0);
  // on a laptop the map runs under the panels, so it is told what they cover
  const wide = useMedia('(min-width: 900px)');

  const open = (id: string | null, next: Change | null = null) => {
    setSelected(id);
    setChange(next);
    setSpot(null);
    if (!id) document.querySelector<HTMLButtonElement>(`[data-case="${selected}"]`)?.focus();
  };
  useKeys({ escape: () => open(null) });
  const pick = (found: Found) => {
    if (found.kind === 'case') return open(found.id);
    const van = board?.ambulances.find((a) => a.id === found.id);
    if (van?.caseId) return open(van.caseId);
    setSelected(null);
    setSpot(found);
    setTab('map');
  };

  const comparing =
    compare.data && compare.data.example === example && compare.data.patients.length >= 2
      ? { data: compare.data, way }
      : null;
  // live lines are drawn while no single case is open
  const map = board && controlScene(board, detail.data, example || !selected ? comparing : null);
  const found =
    spot &&
    (spot.kind === 'ambulance' ? board?.ambulances : board?.hospitals)?.find((x) => x.id === spot.id);
  const camera = found ? { center: found.position, zoom: 14 } : map?.camera;
  const flagged = new Set(board?.alerts.flatMap((a) => (a.caseId ? [a.caseId] : [])));

  return (
    <DeskShell
      flush
      tone="band-navy"
      fit="min-[900px]:h-dvh"
      title={t.title}
      action={
        <>
          <KeyList keys={t.keys} />
          {isAdmin && (
            <Link
              to="/control/admin"
              viewTransition
              className="inline-flex min-h-11 items-center font-semibold underline"
            >
              {t.admin}
            </Link>
          )}
        </>
      }
    >
      {error && <ErrorState message={error.message} onRetry={() => void refetch()} />}
      {!board && !error && <Skeleton lines={8} />}
      {board && map && camera && (
        <>
          <div className="grid grid-cols-2 gap-2 p-2 min-[900px]:hidden">
            {(['list', 'map'] as const).map((v) => (
              <Chip key={v} pressed={tab === v} className="min-h-11!" onClick={() => setTab(v)}>
                {t.tabs[v]}
              </Chip>
            ))}
          </div>
          <div className="relative flex min-h-0 flex-1 flex-col">
            <div
              className={cx(
                'flex min-w-0 flex-col gap-3 overflow-auto border-line bg-page p-3',
                'min-[900px]:absolute min-[900px]:inset-y-0 min-[900px]:left-0 min-[900px]:z-10 min-[900px]:w-80 min-[900px]:border-r-[1.5px]',
                tab !== 'list' && 'max-[899px]:hidden',
                selected && 'max-[899px]:hidden',
              )}
            >
              <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2">
                {(
                  [
                    [t.totals.ambulances, board.totals.freeAmbulances],
                    [t.totals.beds, board.totals.freeBeds],
                    [t.totals.cases, board.totals.openCases],
                    [t.totals.wait, t.totals.min(board.totals.longestWait)],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="flex flex-col-reverse justify-end">
                    <dt className="text-sm text-soft">{label}</dt>
                    <dd className="big m-0 text-[2.5rem]">
                      <Roll>{value}</Roll>
                    </dd>
                  </div>
                ))}
              </dl>
              <Search board={board} onPick={pick} />
              <Alerts board={board} onOpen={(id, kind) => open(id, kind ?? null)} />
              <h2 className="font-semibold">{board.cases.length ? t.cases : t.fleetTitle}</h2>
              {board.cases.length === 0 ? (
                <>
                  <p className="text-soft">
                    {t.none}. {t.noneBody}
                  </p>
                  <FleetList board={board} onPick={(id) => pick({ kind: 'ambulance', id, text: '' })} />
                </>
              ) : (
                <CaseList
                  cases={board.cases}
                  flagged={flagged}
                  selected={selected}
                  onSelect={(id) => open(id)}
                />
              )}
            </div>
            <div
              className={cx(
                'relative min-h-[60vh] min-w-0 flex-1 min-[900px]:absolute min-[900px]:inset-0 min-[900px]:min-h-0',
                (tab !== 'map' || selected) && 'max-[899px]:hidden',
              )}
            >
              <MapView
                className="absolute! inset-0"
                label={t.mapLabel}
                facts={[...board.cases.map((c) => c.address), ...board.hospitals.map((h) => h.name)]}
                scene={map.scene}
                camera={{
                  ...camera,
                  inset: wide ? { left: 320, right: selected ? 360 : 0, bottom: 0 } : undefined,
                }}
              />
              {comparing ? (
                <div
                  className={cx(
                    'absolute right-3 bottom-3 left-3 max-h-[60%] overflow-auto rounded-[14px] border-[1.5px] border-line bg-page px-4 py-3 min-[900px]:left-83',
                    selected && 'min-[900px]:right-93',
                  )}
                >
                  <ComparePanel
                    data={compare.data}
                    way={way}
                    onWay={setWay}
                    example={example}
                    onExample={setExample}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  className="absolute bottom-3 left-3 min-[900px]:left-83 min-h-11 rounded-[10px] border-[1.5px] border-field bg-page px-3 text-sm font-bold"
                  onClick={() => {
                    setExample(true);
                    open(null);
                  }}
                >
                  {t.compare.show}
                </button>
              )}
            </div>
            {selected && (
              <div className="min-w-0 overflow-auto border-line bg-page p-4 min-[900px]:absolute min-[900px]:inset-y-0 min-[900px]:right-0 min-[900px]:z-10 min-[900px]:w-90 min-[900px]:border-l-[1.5px]">
                <CaseDetails
                  key={selected}
                  id={selected}
                  change={change}
                  onChange={setChange}
                  onClose={() => open(null)}
                />
              </div>
            )}
          </div>
        </>
      )}
    </DeskShell>
  );
}
