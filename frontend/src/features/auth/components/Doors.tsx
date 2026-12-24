import type { CSSProperties } from 'react';
import type { Role } from '@/shared/api/contract';
import { useCityNow } from '@/shared/api/hooks/use-city-now';
import { homeFor } from '@/shared/lib/routes';
import { Roll } from '@/shared/ui/Roll';
import { auth } from '../strings';

export type Door = {
  id: keyof typeof auth.doors;
  role: Role;
  path: string;
  /** the colour that grows into the portal */
  colour: 'need' | 'move' | 'ready' | 'navy';
};

const doors: Door[] = [
  { id: 'patient', role: 'patient', path: homeFor.patient, colour: 'need' },
  { id: 'driver', role: 'driver', path: homeFor.driver, colour: 'move' },
  { id: 'hospital', role: 'hospital', path: homeFor.hospital, colour: 'ready' },
  { id: 'control', role: 'control', path: homeFor.control, colour: 'navy' },
  { id: 'admin', role: 'control', path: `${homeFor.control}/admin`, colour: 'navy' },
];

export function Doors({ opening, onOpen }: { opening: Door['id'] | null; onOpen: (d: Door) => void }) {
  const { data } = useCityNow();
  const counts = {
    patient: null,
    driver: data?.freeAmbulances,
    hospital: data?.freeBeds,
    control: data?.openCases,
    admin: data?.reportsToCheck,
  };
  return (
    <nav className="front-doors" aria-label={auth.doorsLabel}>
      {doors.map((door) => {
        const words = auth.doors[door.id];
        return (
          <button
            key={door.id}
            type="button"
            className="door"
            data-door={door.id}
            data-opening={opening === door.id || undefined}
            style={{ '--door': `var(--band-${door.colour})` } as CSSProperties}
            onClick={() => onOpen(door)}
          >
            <span className="door-fill" aria-hidden />
            <span className="door-words">
              <b className="door-name">{words.name}</b>
              <span className="door-line">{words.line}</span>
            </span>
            {words.count && (
              <span className="door-count">
                <b>
                  <Roll>{counts[door.id] ?? '–'}</Roll>
                </b>
                {words.count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
