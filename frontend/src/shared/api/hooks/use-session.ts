import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { create } from 'zustand';
import { api, ApiError, setToken } from '../client';
import { Ok, Session, SignupPending, User, type Role, type SavedPerson } from '../contract';

type SessionState = {
  status: 'unknown' | 'in' | 'out';
  user: User | null;
  /** logged out on purpose */ left: boolean;
  /** logged in by the cookie, not by a form */ restored: boolean;
  /** the server could not say who this is yet */ trouble: boolean;
};
export const useSession = create<SessionState>(() => ({
  status: 'unknown',
  user: null,
  left: false,
  restored: false,
  trouble: false,
}));

const signedIn = (s: Session) => {
  setToken(s.accessToken);
  useSession.setState({ status: 'in', user: s.user, left: false, restored: false });
  return s.user;
};

export const signedOut = (left = false) => {
  setToken(null);
  useSession.setState({ status: 'out', user: null, left });
};

/** On start: the server's cookie says whether someone is still logged in. */
export async function restoreSession() {
  try {
    signedIn(await api('POST', '/auth/refresh', Session));
    useSession.setState({ restored: true });
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return signedOut();
    // No answer is not a "no": stay undecided and ask again.
    useSession.setState({ trouble: true });
    setTimeout(() => {
      if (useSession.getState().status === 'unknown') void restoreSession();
    }, 3000);
  }
}

/** `loading` is for buttons, `error` is the server's sentence. */
function useSigningIn<V>(call: (v: V) => Promise<Session>) {
  const client = useQueryClient();
  return useMutation<User, ApiError, V>({
    mutationFn: async (v) => signedIn(await call(v)),
    onSuccess: () => client.clear(),
  });
}

export const useLogin = () =>
  useSigningIn((v: { phone: string; password: string }) => api('POST', '/auth/login', Session, v));

const leaveServer = () => api('POST', '/auth/leave', Ok).catch(() => {});

/** Signs in with the built-in account of a role, handing back the role this tab had. */
export const useDemoLogin = () =>
  useSigningIn(async (role: Role) => {
    if (useSession.getState().user) await leaveServer();
    return api('POST', `/auth/demo/${role}`, Session);
  });

/** Open portals: the tab is back on the front page. Running cases carry on. */
export function leavePortal() {
  signedOut();
  void leaveServer();
}
export const useVerify = () =>
  useSigningIn((v: { phone: string; code: string }) => api('POST', '/auth/verify', Session, v));

export const useSignup = () =>
  useMutation<SignupPending, ApiError, { name: string; phone: string; password: string }>({
    mutationFn: (v) => api('POST', '/auth/signup', SignupPending, v),
  });

export function useLogout() {
  const client = useQueryClient();
  return useCallback(async () => {
    await api('POST', '/auth/logout', Ok).catch(() => {});
    signedOut(true);
    client.clear();
  }, [client]);
}

const useUserMutation = <V>(call: (v: V) => Promise<User>) =>
  useMutation<User, ApiError, V>({ mutationFn: call, onSuccess: (user) => useSession.setState({ user }) });

export const useUpdateMe = () =>
  useUserMutation((savedPeople: SavedPerson[]) => api('PATCH', '/me', User, { savedPeople }));
export const useAppeal = () =>
  useUserMutation((v: { caseId: string; text: string }) =>
    api('POST', `/reports/${v.caseId}/appeal`, User, { text: v.text }),
  );
/** Counts and badge change when cases close, so profile screens ask again. */
export const useRefreshMe = () => useUserMutation(() => api('GET', '/me', User));
