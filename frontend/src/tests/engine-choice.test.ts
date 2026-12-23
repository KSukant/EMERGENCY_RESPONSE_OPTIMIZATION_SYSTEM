import { describe, expect, it } from 'vitest';
import { chooseAmbulance, eligibleAmbulances, eligibleHospitals } from '@/mock/engine/choose';
import { T0, withCase } from './setup-state';

describe('1. choosing', () => {
  it('skips off-duty or old-GPS ambulances and hospitals with no bed or specialist', () => {
    const { s, c } = withCase('heart');
    const first = chooseAmbulance(s, c, T0)!.ambulance;

    first.onDuty = false;
    expect(eligibleAmbulances(s, c, T0).map((a) => a.id)).not.toContain(first.id);

    first.onDuty = true;
    first.lastSeenAt = T0 - 61_000;
    expect(eligibleAmbulances(s, c, T0).map((a) => a.id)).not.toContain(first.id);

    const names = eligibleHospitals(s, c).map((h) => h.name);
    expect(names).not.toContain('Harbour Clinic'); // no heart doctor
    expect(names).not.toContain('Riverside Hospital'); // no ICU bed
    expect(names).toContain('Coastline Hospital');
    for (const bed of s.hospitals.find((h) => h.name === 'Coastline Hospital')!.beds)
      if (bed.ward === 'icu') bed.state = 'in_use';
    expect(eligibleHospitals(s, c).map((h) => h.name)).not.toContain('Coastline Hospital');
  });
});
