import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../client';
import { CaseDetail, type Speciality, type Ward } from '../contract';
import { HospitalBoard, PastArrival, type PrepItem, type RejectReason } from '../contract-desk';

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

function useBoardMutation<V>(call: (v: V) => Promise<HospitalBoard>) {
  const client = useQueryClient();
  return useMutation<HospitalBoard, ApiError, V>({
    mutationFn: call,
    onSuccess: (board) => client.setQueryData(KEY, board),
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

const send = (method: string, path: string, body?: unknown) => api(method, path, HospitalBoard, body);

export const useAnswerRequest = () =>
  useBoardMutation((v: { id: string; answer: 'accept' | 'reject'; reason?: RejectReason }) =>
    send('POST', `/hospital-requests/${v.id}/${v.answer}`, { reason: v.reason }),
  );
export const usePrep = () =>
  useBoardMutation((v: { caseId: string; item: PrepItem; done: boolean }) =>
    send('POST', `/cases/${v.caseId}/prep`, { item: v.item, done: v.done }),
  );
export const useSetBed = () =>
  useBoardMutation((v: { id: string; state: 'free' | 'in_use'; confirmHeld?: boolean }) =>
    send('PATCH', `/beds/${v.id}`, { state: v.state, confirmHeld: v.confirmHeld }),
  );
export const useConfirmWard = () => useBoardMutation((ward: Ward) => send('POST', `/wards/${ward}/confirm`));
export const useDoctorDuty = () =>
  useBoardMutation((v: { speciality: Speciality; onDuty: boolean }) =>
    send('PATCH', `/specialists/${v.speciality}`, { onDuty: v.onDuty }),
  );
export const useAccepting = () =>
  useBoardMutation((v: { accepting: boolean; reason?: string; until?: number }) =>
    send('POST', '/hospitals/me/accepting', v),
  );

export function useReceived() {
  const client = useQueryClient();
  return useMutation<CaseDetail, ApiError, string>({
    mutationFn: (caseId) => api('POST', `/cases/${caseId}/received`, CaseDetail),
    onSettled: () => client.invalidateQueries(),
  });
}
