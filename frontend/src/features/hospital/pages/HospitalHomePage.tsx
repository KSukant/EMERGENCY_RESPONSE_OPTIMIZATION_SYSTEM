import { Ward } from '@/shared/api/contract';
import { useMyCases } from '@/shared/api/hooks/use-cases';
import { useHospitals } from '@/shared/api/hooks/use-fleet';
import { useSession } from '@/shared/api/hooks/use-session';
import { minutes } from '@/shared/lib/time';
import { DeskShell } from '@/shared/ui/DeskShell';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { ui } from '@/shared/ui/strings';
import { hospital as t } from '../strings';

export default function HospitalHomePage() {
  const hospitalId = useSession((s) => s.user?.hospitalId);
  const cases = useMyCases();
  const hospitals = useHospitals();
  const mine = hospitals.data?.find((h) => h.id === hospitalId);

  return (
    <DeskShell title={t.title(mine?.name)}>
      <section>
        <h2 className="font-semibold text-soft">{t.incoming}</h2>
        {cases.isLoading && <Skeleton />}
        {cases.error && <ErrorState message={cases.error.message} onRetry={() => void cases.refetch()} />}
        {cases.data?.length === 0 && <EmptyState title={t.none}>{t.noneBody}</EmptyState>}
        <ul className="m-0 list-none p-0">
          {cases.data?.map((c) => {
            const eta = c.etaToHospital ?? c.etaToPatient;
            return (
              <li
                key={c.id}
                className="grid grid-cols-[6rem_1fr] items-center gap-4 border-t-[1.5px] border-line py-3"
              >
                <b className="wide text-xl">{eta === null ? '–' : t.eta(minutes(eta))}</b>
                <div className="min-w-0">
                  <p className="font-semibold break-words">
                    {ui.patientLine(ui.caseType[c.type], c.patient.sex, c.patient.age)}
                  </p>
                  <p className="text-soft">
                    {ui.state[c.state]}. {t.prep(c.bedName, c.prep.doctor)}
                  </p>
                  {c.crewReport && (
                    <p className="break-words">
                      {t.crewLabel}: {t.crew(c.crewReport.awake, c.crewReport.breathing, c.crewReport.oxygen)}
                      . {c.crewReport.note}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <section className="self-start rounded-[14px] bg-wash p-5">
        <h2 className="font-semibold text-soft">{t.beds}</h2>
        {hospitals.isLoading && <Skeleton />}
        {hospitals.error && (
          <ErrorState message={hospitals.error.message} onRetry={() => void hospitals.refetch()} />
        )}
        {mine &&
          Ward.options.map((ward) => (
            <p
              key={ward}
              className="flex justify-between gap-3 border-t-[1.5px] border-line py-3 font-semibold"
            >
              {t.ward[ward]}
              <span className="font-normal text-soft">
                {t.free(mine.beds[ward].free, mine.beds[ward].total)}
              </span>
            </p>
          ))}
      </section>
    </DeskShell>
  );
}
