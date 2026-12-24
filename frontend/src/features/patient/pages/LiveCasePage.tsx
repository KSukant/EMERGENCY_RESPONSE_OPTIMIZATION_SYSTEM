import { Phone, Share2, SquarePen } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useCase, useShare } from '@/shared/api/hooks/use-cases';
import { useSession } from '@/shared/api/hooks/use-session';
import { caseMap } from '@/shared/lib/case-view';
import { clock } from '@/shared/lib/time';
import { useNow } from '@/shared/lib/use-now';
import { useTab } from '@/shared/lib/use-tab';
import { MapView } from '@/shared/map/MapView';
import { Button } from '@/shared/ui/Button';
import { Call108 } from '@/shared/ui/Call108';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageShell } from '@/shared/ui/PageShell';
import { ReadyRace } from '@/shared/ui/ReadyRace';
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
  const view = c && liveCopy(c, now);
  useTab(
    view
      ? typeof view.big === 'number'
        ? `${view.big} min, ${view.ambulance.name.toLowerCase()}`
        : view.pill
      : '',
    !!view?.open,
  );

  if (!c || !view) {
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
    <PageShell flush split back={view.open && role === 'patient' ? undefined : back}>
      <h1 className="sr-only">{t.liveTitle}</h1>
      <div className="relative flex min-h-[37dvh] flex-1 flex-col">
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
          className="absolute top-3 left-3 max-w-[70%] overflow-clip rounded-[10px] bg-ink px-4 py-3 text-[0.9375rem] font-semibold text-page"
        >
          <span key={view.pill} className="roll">
            {view.pill}
          </span>
        </p>
      </div>
      <div className="split-panel grid gap-3 px-5 pt-3 pb-1">
        <TimeNumber huge value={view.big} caption={view.line} />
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
        <ReadyRace
          ambulance={view.ambulance}
          hospital={view.hospital}
          prep={view.stage === 'received' ? { bed: true, doctor: true, trolley: true } : c.prep}
          gate={c.hospital?.gate}
          live={view.open}
        />
        <div key={view.tip} className="border-t-[1.5px] border-line pt-3 text-[0.9375rem] leading-snug">
          <b className="mb-1 block text-base">{view.tipTitle}</b>
          {view.tip}
        </div>
        {view.open ? (
          <div className="keep-low">
            <div className="grid auto-cols-fr grid-flow-col gap-2">
              {view.callDriver && (
                <a href={`tel:${view.callDriver}`} className="action border-move bg-move text-on">
                  <Phone size={20} aria-hidden />
                  {t.call}
                </a>
              )}
              <button type="button" className="action" onClick={() => setPanel('extras')}>
                <SquarePen size={20} aria-hidden />
                {t.extras}
              </button>
              <button type="button" className="action" onClick={shareMap} disabled={share.isPending}>
                <Share2 size={20} aria-hidden />
                {t.share}
              </button>
            </div>
            <div className="flex justify-between">
              <button type="button" className="link" onClick={() => setPanel('why')}>
                {t.why}
              </button>
              {!c.verified && !c.callerPhone && <GuestPhone caseId={c.id} />}
              {view.canCancel && (
                <button type="button" className="link" onClick={() => setPanel('cancel')}>
                  {t.cancel}
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <Link
              to={view.stage === 'cancelled' ? '/sos' : back}
              viewTransition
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
      <Sheet open={panel === 'why'} title={t.whyTitle} onClose={close}>
        <h3 className="font-semibold">{t.whyAmbulance}</h3>
        <p className="mb-3">{c.reason.ambulance || t.whyNone}</p>
        <h3 className="font-semibold">{t.whyHospital}</h3>
        <p>{c.reason.hospital || t.whyNone}</p>
      </Sheet>
      <Sheet open={!!link} title={t.shareTitle} onClose={() => setLink('')}>
        <p className="mb-2">{t.shareBody}</p>
        <p className="rounded-[10px] bg-wash p-3 break-all select-all">{link}</p>
      </Sheet>
      <CancelDialog caseId={c.id} open={panel === 'cancel'} onClose={close} />
      {panel === 'extras' && <ExtrasSheet c={c} open onClose={close} />}
    </PageShell>
  );
}
