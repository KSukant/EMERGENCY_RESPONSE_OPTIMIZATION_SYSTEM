import type { Stage } from '@/shared/lib/case-view';

export const live = {
  title: 'Live map',
  mapLabel: 'Map with the ambulance and the hospital',
  headline: {
    finding: 'Finding an ambulance',
    offered: 'Asking a crew',
    to_patient: 'Ambulance is on the way',
    with_patient: 'The crew is with the patient',
    to_hospital: 'Going to hospital',
    arrived: 'At the hospital',
    received: 'Patient received',
    cancelled: 'Cancelled',
    no_ambulance: 'Waiting for a free ambulance',
  } satisfies Record<Stage, string>,
  toPatient: 'min until the ambulance arrives',
  toHospital: 'min to the hospital',
  here: 'Here',
  ambulance: (n: string | undefined) => (n ? `Ambulance ${n}` : 'Ambulance'),
  hospital: 'Hospital',
  ready: 'Bed and doctor ready',
  preparing: 'Getting ready',
  choosing: 'Choosing',
  badTitle: 'This link does not work',
  badBody: 'Check that the whole link was copied, or ask for it again. In an emergency, call 108.',
  closedTitle: 'This live link has stopped',
  closedBody: 'The case has closed, so there is nothing more to follow. We hope everyone is well.',
};
