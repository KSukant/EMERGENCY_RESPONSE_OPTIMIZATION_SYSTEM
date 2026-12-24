/** Open portals: a click signs in with the built-in account of that role. Never against a real backend. */
export const openPortals = (mode: string | undefined, login: string | undefined) =>
  mode !== 'real' && login !== 'on';

export const OPEN_PORTALS = openPortals(import.meta.env.VITE_API_MODE, import.meta.env.VITE_LOGIN);
