import type { Role } from '@/shared/api/contract';

export const homeFor: Record<Role, string> = {
  patient: '/patient',
  driver: '/driver',
  hospital: '/hospital',
  control: '/control',
};

const RETURN_KEY = 'eros.returnTo';

export const rememberReturn = (path: string) => sessionStorage.setItem(RETURN_KEY, path);

/** Where to go after logging in: the page the session dropped on, if this role may see it. */
export function takeReturn(role: Role) {
  const path = sessionStorage.getItem(RETURN_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  return path && path.startsWith(homeFor[role]) ? path : homeFor[role];
}
