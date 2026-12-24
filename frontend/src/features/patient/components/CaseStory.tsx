import type { Case, Position } from '@/shared/api/contract';
import { useCase } from '@/shared/api/hooks/use-cases';
import { roadRoute } from '@/shared/lib/roads';
import { MapView } from '@/shared/map/MapView';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Timeline } from '@/shared/ui/Timeline';
import { patient as t } from '../strings';

/** The timeline of one case, fetched when it is first shown. */
export function CaseStory({ id }: { id: string }) {
  const detail = useCase(id);
  if (detail.error)
    return <ErrorState message={detail.error.message} onRetry={() => void detail.refetch()} />;
  return detail.data ? <Timeline items={detail.data.events} /> : <Skeleton />;
}

/** The whole road of a past case. Older records kept none, so it is worked out from hospital to door. */
export function CaseRoad({ c }: { c: Case }) {
  const hospital = useCase(c.id).data?.hospital;
  const kept = [c.legToPatient, c.legToHospital].flatMap((leg) => (leg ? [leg.points] : []));
  const roads: Position[][] = kept.length || !hospital ? kept : [roadRoute(c.position, hospital.position)];
  return (
    <MapView
      className="min-h-0 flex-1"
      label={t.mapLabel}
      facts={[c.address, c.hospitalName ?? t.history.noHospital]}
      camera={{ fit: [c.position, ...roads.flat()], zoom: 13, pad: { top: 72, bottom: 48 } }}
      scene={{
        roads,
        pin: c.position,
        hospitals: hospital ? [{ id: hospital.id, position: hospital.position, name: hospital.name, fill: 1 }] : [],
      }}
    />
  );
}
