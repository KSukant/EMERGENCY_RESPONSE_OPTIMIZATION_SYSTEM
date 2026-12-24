import type { ReactNode } from 'react';
import { useParams } from 'react-router';
import { useLiveView } from '@/shared/api/hooks/use-cases';
import { ambulanceShare, caseMap, stageOf } from '@/shared/lib/case-view';
import { legProgress } from '@/shared/lib/path';
import { useNow } from '@/shared/lib/use-now';
import { MapView } from '@/shared/map/MapView';
import { Call108 } from '@/shared/ui/Call108';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageShell } from '@/shared/ui/PageShell';
import { ReadyRace } from '@/shared/ui/ReadyRace';
import { Skeleton } from '@/shared/ui/Skeleton';
import { TimeNumber } from '@/shared/ui/TimeNumber';
import { live as t } from '../strings';

/** A link with nothing to show still fills the window with what to know. */
function Message({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <div className="grid flex-1 content-center justify-items-start gap-4 rounded-[14px] bg-wash p-6 min-[900px]:p-16">
      <h1 className="title text-[2.5rem] min-[900px]:text-[5rem]">{title}</h1>
      <p className="text-lg min-[900px]:text-[1.5rem]">{body}</p>
      {children}
    </div>
  );
}

/** Read only: no names, no phone numbers. */
export default function LiveSharePage() {
  const { token } = useParams();
  const query = useLiveView(token!);
  const now = useNow();

  if (query.error?.code === 'link_closed') {
    return (
      <PageShell>
        <Message title={t.closedTitle} body={t.closedBody} />
      </PageShell>
    );
  }
  if (query.error?.code === 'not_found') {
    return (
      <PageShell>
        <Message title={t.badTitle} body={t.badBody}>
          <Call108 />
        </Message>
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
  const done = stage === 'received';
  const map = caseMap({
    ...c,
    ambulance: c.ambulance && { id: 'shared', ...c.ambulance },
    hospital: c.hospital && { id: 'shared', ...c.hospital },
  });
  const leg = stage === 'to_patient' ? c.legToPatient : stage === 'to_hospital' ? c.legToHospital : null;
  // The demo runs ten times faster than the road, so minutes shown are road minutes.
  const speed = Number(import.meta.env.VITE_DEMO_SPEED) || 10;
  const left = leg ? Math.ceil(((1 - legProgress(leg, now)) * leg.duration * speed) / 60_000) : 0;
  const prep = done ? { bed: true, doctor: true, trolley: true } : c.prep;
  const hospital = done
    ? t.headline.received
    : !c.hospital
      ? t.choosing
      : c.prep.bed && c.prep.doctor
        ? t.ready
        : t.preparing;

  return (
    <PageShell flush split>
      <h1 className="sr-only">{t.title}</h1>
      <div className="relative flex min-h-[37dvh] flex-1 flex-col">
        <MapView
          className="flex-1"
          label={t.mapLabel}
          facts={[t.headline[stage], `${c.hospital?.name ?? t.hospital}: ${hospital}`]}
          camera={map.camera}
          scene={map.scene}
        />
        <p
          role="status"
          className="absolute top-3 left-3 max-w-[70%] overflow-clip rounded-[10px] bg-ink px-4 py-3 text-[0.9375rem] font-semibold text-page"
        >
          <span key={stage} className="roll">
            {t.headline[stage]}
          </span>
        </p>
      </div>
      <div className="split-panel grid gap-4 px-5 pt-4 pb-5">
        {done && <TimeNumber huge value={t.safe} caption={t.safeBody} />}
        {leg && (
          <TimeNumber huge value={left || t.here} caption={stage === 'to_patient' ? t.toPatient : t.toHospital} />
        )}
        <ReadyRace
          ambulance={{
            name: t.ambulance(c.ambulance?.number),
            state: t.headline[stage],
            share: ambulanceShare(c, now),
          }}
          hospital={{ name: c.hospital?.name ?? t.hospital, state: hospital }}
          prep={prep}
          gate={c.hospital?.gate}
          live={!done && stage !== 'cancelled'}
        />
      </div>
    </PageShell>
  );
}
