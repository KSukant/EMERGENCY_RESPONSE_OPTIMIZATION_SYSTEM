export const control = {
  title: 'Control room',
  cases: 'Open cases',
  none: 'No open cases',
  noneBody: 'New SOS requests show here at once.',
  critical: 'Critical',
  unverified: 'Not verified',
  ambulances: 'Ambulances',
  ambulance: (n: string, driver: string, type: string) => `${n}, ${driver}, ${type}`,
  status: { off: 'Off duty', busy: 'On a case', free: 'Free', old: 'GPS old' },
};
