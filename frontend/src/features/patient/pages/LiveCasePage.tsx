import { Phone } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useCase, useShare } from '@/shared/api/hooks/use-cases';
import { useSession } from '@/shared/api/hooks/use-session';
import { caseMap } from '@/shared/lib/case-view';
import { clock } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { MapView } from '@/shared/map/MapView';
import { Button } from '@/shared/ui/Button';
import { Call108 } from '@/shared/ui/Call108';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageShell } from '@/shared/ui/PageShell';
import { ProgressLane } from '@/shared/ui/ProgressLane';
import { Sheet } from '@/shared/ui/Sheet';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StatusStrip } from '@/shared/ui/StatusStrip';
import { TimeNumber } from '@/shared/ui/TimeNumber';
import { toast } from '@/shared/ui/toast-store';
import { CancelDialog } from '../components/CancelDialog';
import { ExtrasSheet } from '../components/ExtrasSheet';
import { GuestPhone } from '../components/GuestPhone';
import { liveCopy } from '../hooks/use-live-copy';
import { patient as t } from '../strings';

export default function LiveCasePage() {
  const { id } = useParams();
  const role = useSession((s) => s.user?.role);
  const query = useCase(id);
  const share = useShare(id!);
  const now = useNow();
  const [panel, setPanel] = useState<'why' | 'cancel' | 'extras' | null>(null);
  const [link, setLink] = useState('');
  const back = role === 'patient' ? '/patient' : '/';
  const c = query.data;

  if (!c) {
    return (
      <PageShell back={back} title={t.liveTitle}>
        {query.error ? (
          <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
        ) : (
          <Skeleton />
        )}
      </PageShell>
    );
  }

  const view = liveCopy(c, now);
  const map = caseMap(c);
  const close = () => setPanel(null);

  const shareMap = () =>
    share.mutate(undefined, {
      onSuccess: async ({ token }) => {
        const url = `${location.origin}/live/${token}`;
        try {
          await navigator.clipboard.writeText(url);
          toast(t.shared);
        } catch {
          setLink(url);
        }
      },
      onError: (e) => toast(e.message),
    });

  return (
    // Once the case is over there is somewhere to go back to; while it runs the patient stays here.
    <PageShell flush back={view.open && role === 'patient' ? undefined : back}>
      <h1 className="sr-only">{t.liveTitle}</h1>
      <div className="relative flex min-h-64 flex-1 flex-col">
        <MapView
          className="flex-1"
          label={t.mapLabel}
          facts={[
            view.pill,
            `${view.ambulance.name}: ${view.ambulance.state}`,
            `${view.hospital.name}: ${view.hospital.state}`,
            c.address,
          ]}
          camera={map.camera}
          scene={map.scene}
        />
        <p
          role="status"
          className="absolute top-4 left-4 max-w-[70%] rounded bg-ink px-3 py-2 text-sm font-semibold text-page"
        >
          {view.pill}
        </p>
      </div>
      <div className="grid gap-4 px-5.5 pt-4.5 pb-5">
        <TimeNumber value={view.big} caption={view.line} />
        {view.stage === 'no_ambulance' && <Call108 />}
        {view.offline && (
          <StatusStrip tone="notice">
            {t.offline.title}
            <span className="block font-normal">{t.offline.next}</span>
          </StatusStrip>
        )}
        {view.changed && c.hospitalChange && (
          <StatusStrip tone="notice">
            {t.changed.title(c.hospitalChange.name)}
            <span className="block font-normal">
              {c.hospitalChange.reason}, {clock(c.hospitalChange.at)}
            </span>
          </StatusStrip>
        )}
        <div className="grid gap-3">
          <ProgressLane
            name={view.ambulance.name}
            state={view.ambulance.state}
            value={view.ambulance.share}
            tone="move"
          />
          <ProgressLane
            name={view.hospital.name}
            state={view.hospital.state}
            value={view.hospital.share}
            tone="ready"
          />
        </div>
        <div className="border-t-[1.5px] border-line pt-3.5 text-[0.9375rem]">
          <b className="mb-0.5 block text-base">{view.tipTitle}</b>
          {view.tip}
        </div>
        {view.open ? (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              {view.callDriver ? (
                <a
                  href={`tel:${view.callDriver}`}
                  className="flex min-h-13 items-center justify-center gap-2 rounded-[10px] bg-move px-3 font-bold text-on"
                >
                  <Phone size={18} aria-hidden />
                  {t.call}
                </a>
              ) : (
                <Button onClick={() => setPanel('extras')}>{t.extras}</Button>
              )}
              <Button onClick={shareMap} loading={share.isPending}>
                {t.share}
              </Button>
            </div>
            {view.callDriver && <Button onClick={() => setPanel('extras')}>{t.extras}</Button>}
            <Button look="plain" onClick={() => setPanel('why')}>
              {t.why}
            </Button>
            {view.canCancel && (
              <Button look="plain" onClick={() => setPanel('cancel')}>
                {t.cancel}
              </Button>
            )}
            {!c.verified && !c.callerPhone && <GuestPhone caseId={c.id} />}
          </>
        ) : (
          <>
            <Link
              to={view.stage === 'cancelled' ? '/sos' : back}
              className="flex min-h-13 items-center justify-center rounded-[10px] border-[1.5px] border-field font-bold"
            >
              {view.stage === 'cancelled' ? t.again : t.done}
            </Link>
            <Button look="plain" onClick={() => setPanel('why')}>
              {t.why}
            </Button>
          </>
        )}
      </div>
      <Sheet open={panel === 'why'} title={t.why} onClose={close}>
        <h3 className="font-semibold">{t.whyAmbulance}</h3>
        <p className="mb-3">{c.reason.ambulance || t.whyNone}</p>
        <h3 className="font-semibold">{t.whyHospital}</h3>
        <p>{c.reason.hospital || t.whyNone}</p>
      </Sheet>
      <Sheet open={!!link} title={t.shareTitle} onClose={() => setLink('')}>
        <p className="mb-2">{t.shareBody}</p>
        <p className="rounded-lg bg-wash p-3 break-all select-all">{link}</p>
      </Sheet>
      <CancelDialog caseId={c.id} open={panel === 'cancel'} onClose={close} />
      {panel === 'extras' && <ExtrasSheet c={c} open onClose={close} />}
    </PageShell>
  );
}
