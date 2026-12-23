import { useParams } from 'react-router';
import { useLiveView } from '@/shared/api/hooks/use-cases';
import { ambulanceShare, caseMap, prepShare, stageOf } from '@/shared/lib/case-view';
import { legProgress } from '@/shared/lib/path';
import { useNow } from '@/shared/lib/use-now';
import { MapView } from '@/shared/map/MapView';
import { Call108 } from '@/shared/ui/Call108';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageShell } from '@/shared/ui/PageShell';
import { ProgressLane } from '@/shared/ui/ProgressLane';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TimeNumber } from '@/shared/ui/TimeNumber';
import { live as t } from '../strings';

/** Read only: no names, no phone numbers. */
export default function LiveSharePage() {
  const { token } = useParams();
  const query = useLiveView(token!);
  const now = useNow();

  if (query.error?.code === 'link_closed') {
    return (
      <PageShell title={t.closedTitle}>
        <p>{t.closedBody}</p>
      </PageShell>
    );
  }
  if (query.error?.code === 'not_found') {
    return (
      <PageShell title={t.badTitle}>
        <p>{t.badBody}</p>
        <Call108 />
      </PageShell>
    );
  }
  const c = query.data;
  if (!c) {
    return (
      <PageShell title={t.title}>
        {query.error ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : (
          <Skeleton />
        )}
      </PageShell>
    );
  }

  const stage = stageOf(c);
  const map = caseMap({
    ...c,
    ambulance: c.ambulance && { id: 'shared', ...c.ambulance },
    hospital: c.hospital && { id: 'shared', ...c.hospital },
  });
  const leg = stage === 'to_patient' ? c.legToPatient : stage === 'to_hospital' ? c.legToHospital : null;
  // The demo runs ten times faster than the road, so minutes shown are road minutes.
  const speed = Number(import.meta.env.VITE_DEMO_SPEED) || 10;
  const left = leg ? Math.ceil(((1 - legProgress(leg, now)) * leg.duration * speed) / 60_000) : 0;
  const hospital = !c.hospital ? t.choosing : c.prep.bed && c.prep.doctor ? t.ready : t.preparing;

  return (
    <PageShell flush>
      <h1 className="sr-only">{t.title}</h1>
      <div className="flex min-h-64 flex-1 flex-col">
        <MapView
          className="flex-1"
          label={t.mapLabel}
          facts={[t.headline[stage], `${c.hospital?.name ?? t.hospital}: ${hospital}`]}
          camera={map.camera}
          scene={map.scene}
        />
      </div>
      <div className="grid gap-4 px-5.5 pt-4.5 pb-5">
        <p role="status" className="wide text-xl font-bold">
          {t.headline[stage]}
        </p>
        {leg && (
          <TimeNumber value={left || t.here} caption={stage === 'to_patient' ? t.toPatient : t.toHospital} />
        )}
        <ProgressLane
          name={t.ambulance(c.ambulance?.number)}
          state={t.headline[stage]}
          value={ambulanceShare(c, now)}
          tone="move"
        />
        <ProgressLane
          name={c.hospital?.name ?? t.hospital}
          state={hospital}
          value={prepShare(c.prep)}
          tone="ready"
        />
      </div>
    </PageShell>
  );
}
