export const hospital = {
  title: (name: string | undefined) => name ?? 'Hospital',
  incoming: 'Incoming patients',
  none: 'No one on the way',
  noneBody: 'New alerts show here first.',
  eta: (min: number) => `${min} min`,
  prep: (bed: string, ready: boolean) => `${bed || 'No bed yet'}${ready ? ', doctor ready' : ''}`,
  crew: (awake: boolean, breathing: boolean, oxygen: boolean) =>
    [awake && 'Awake', breathing && 'Breathing', oxygen && 'On oxygen'].filter(Boolean).join(', ') ||
    'Nothing ticked',
  crewLabel: 'Crew report',
  beds: 'Beds',
  ward: { icu: 'ICU', emergency: 'Emergency', general: 'General', labour: 'Labour room' },
  free: (free: number, total: number) => `${free} free of ${total}`,
};
