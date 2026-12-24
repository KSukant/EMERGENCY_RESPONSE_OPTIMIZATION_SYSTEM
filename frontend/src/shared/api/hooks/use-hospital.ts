import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../client';
import { CaseDetail, type Speciality, type Ward } from '../contract';
import { HospitalBoard, PastArrival, type PrepItem, type RejectReason } from '../contract-desk';
import { optimistic } from '../optimistic';

const KEY = ['hospital-board'];

/** Asking also tells the server that this hospital's staff are watching. */
export const useHospitalBoard = () =>
  useQuery<HospitalBoard, ApiError>({
    queryKey: KEY,
    queryFn: () => api('GET', '/hospitals/me', HospitalBoard),
    refetchInterval: 2000,
    refetchIntervalInBackground: true,
  });

export const useArrivalHistory = () =>
  useQuery<PastArrival[], ApiError>({
    queryKey: ['hospital-history'],
    queryFn: () => api('GET', '/hospitals/me/history', PastArrival.array()),
  });

/** `change` is what the screen shows until the server has answered. */
function useBoardMutation<V>(
  call: (v: V) => Promise<HospitalBoard>,
  change: (board: HospitalBoard, v: V) => HospitalBoard,
) {
  const client = useQueryClient();
  return useMutation<HospitalBoard, ApiError, V, { before: HospitalBoard | undefined }>({
    mutationFn: call,
    ...optimistic(client, KEY, change),
    onSuccess: (board) => client.setQueryData(KEY, board),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

const send = (method: string, path: string, body?: unknown) => api(method, path, HospitalBoard, body);

export const useAnswerRequest = () =>
  useBoardMutation(
    (v: { id: string; answer: 'accept' | 'reject'; reason?: RejectReason }) =>
      send('POST', `/hospital-requests/${v.id}/${v.answer}`, { reason: v.reason }),
    (board) => ({ ...board, request: null }),
  );
export const usePrep = () =>
  useBoardMutation(
    (v: { caseId: string; item: PrepItem; done: boolean }) =>
      send('POST', `/cases/${v.caseId}/prep`, { item: v.item, done: v.done }),
    (board, v) => ({
      ...board,
      arrivals: board.arrivals.map((c) =>
        c.id === v.caseId ? { ...c, prep: { ...c.prep, [v.item]: v.done } } : c,
      ),
    }),
  );
export const useSetBed = () =>
  useBoardMutation(
    (v: { id: string; state: 'free' | 'in_use'; confirmHeld?: boolean }) =>
      send('PATCH', `/beds/${v.id}`, { state: v.state, confirmHeld: v.confirmHeld }),
    (board, v) => ({
      ...board,
      beds: board.beds.map((b) => (b.id === v.id ? { ...b, state: v.state } : b)),
    }),
  );
export const useConfirmWard = () =>
  useBoardMutation(
    (ward: Ward) => send('POST', `/wards/${ward}/confirm`),
    (board, ward) => ({
      ...board,
      checks: board.checks.map((c) => (c.ward === ward ? { ...c, confirmedAt: Date.now() } : c)),
    }),
  );
export const useDoctorDuty = () =>
  useBoardMutation(
    (v: { speciality: Speciality; onDuty: boolean }) =>
      send('PATCH', `/specialists/${v.speciality}`, { onDuty: v.onDuty }),
    (board, v) => ({
      ...board,
      hospital: {
        ...board.hospital,
        specialists: { ...board.hospital.specialists, [v.speciality]: v.onDuty },
      },
    }),
  );
export const useAccepting = () =>
  useBoardMutation(
    (v: { accepting: boolean; reason?: string; until?: number }) => send('POST', '/hospitals/me/accepting', v),
    (board, v) => ({
      ...board,
      hospital: {
        ...board.hospital,
        accepting: v.accepting,
        stopReason: v.reason ?? '',
        acceptingAgainAt: v.until ?? null,
      },
    }),
  );

export function useReceived() {
  const client = useQueryClient();
  return useMutation<CaseDetail, ApiError, string>({
    mutationFn: (caseId) => api('POST', `/cases/${caseId}/received`, CaseDetail),
    onSettled: () => client.invalidateQueries(),
  });
}
