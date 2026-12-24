import { AnimatePresence, domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { useCase } from '@/shared/api/hooks/use-cases';
import { useDriverState } from '@/shared/api/hooks/use-driver';
import { useNotices } from '@/shared/api/hooks/use-events';
import { ErrorState } from '@/shared/ui/ErrorState';
import { OfflineBanner } from '@/shared/ui/OfflineBanner';
import { PageShell } from '@/shared/ui/PageShell';
import { Skeleton } from '@/shared/ui/Skeleton';
import { toast } from '@/shared/ui/toast-store';
import { Driving } from '../components/Driving';
import { NewCase } from '../components/NewCase';
import { OnStandby } from '../components/OnStandby';
import { useQueue } from '../hooks/queue';
import { useActions } from '../hooks/use-actions';
import { usePresence } from '../hooks/use-presence';
import { driver as t } from '../strings';

export default function DriverHomePage() {
  const state = useDriverState();
  const d = state.data;
  const current = useCase(d?.caseId);
  const presence = usePresence(!!d?.ambulance.onDuty);
  useActions();
  const queued = useQueue((s) => s.items.length);
  const expired = useNotices((s) => s.expired);
  const mine = d?.ambulance.id;

  useEffect(() => {
    if (expired?.ambulanceId && expired.ambulanceId === mine) toast(t.offer.passed);
  }, [expired, mine]);

  const offer = d?.offer;
  const driving = d?.caseId && current.data;
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {/* lies over the screen below, which is already usable while this slides away */}
        <AnimatePresence>
          {offer && (
            <m.div
              key={offer.id}
              className="fixed inset-0 z-40 overflow-auto bg-offer"
              initial={{ y: '-101%' }}
              animate={{ y: 0 }}
              exit={{ y: '-101%' }}
              transition={{ duration: 0.45, ease: [0.3, 0.7, 0.2, 1] }}
            >
              <NewCase offer={offer} from={d!.ambulance.position} />
            </m.div>
          )}
        </AnimatePresence>
      </MotionConfig>
      <div inert={!!offer}>
        <OfflineBanner queued={queued} />
        <PageShell
          flush
          split
          land
          tone="band-move"
          action={
            <>
              {d && <span className="text-sm text-soft">{t.unit(d.ambulance.number, d.ambulance.type)}</span>}
              <Link
                to="/driver/history"
                viewTransition
                className="inline-flex min-h-11 min-w-11 items-center justify-end font-semibold underline"
              >
                {t.history}
              </Link>
            </>
          }
        >
          {!d && state.error && (
            <ErrorState message={state.error.message} onRetry={() => void state.refetch()} />
          )}
          {!d && !state.error && <Skeleton />}
          {d?.caseId &&
            !current.data &&
            (current.error ? (
              <ErrorState message={current.error.message} onRetry={() => void current.refetch()} />
            ) : (
              <Skeleton />
            ))}
          {driving ? (
            <Driving key={current.data!.id} c={current.data!} presence={presence} />
          ) : (
            d && !d.caseId && <OnStandby d={d} presence={presence} />
          )}
        </PageShell>
      </div>
    </LazyMotion>
  );
}
