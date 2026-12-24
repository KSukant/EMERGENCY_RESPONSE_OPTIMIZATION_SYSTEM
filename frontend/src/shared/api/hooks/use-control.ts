import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../client';
import { CaseDetail } from '../contract';
import { CaseOptions, Compare, ControlBoard } from '../contract-desk';
import { optimistic } from '../optimistic';

export const useControlBoard = () =>
  useQuery<ControlBoard, ApiError>({
    queryKey: ['control', 'board'],
    queryFn: () => api('GET', '/control/board', ControlBoard),
    refetchInterval: 2000,
  });

export const useCaseOptions = (id: string | null) =>
  useQuery<CaseOptions, ApiError>({
    queryKey: ['control', 'options', id],
    queryFn: () => api('GET', `/cases/${id}/options`, CaseOptions),
    enabled: !!id,
    refetchInterval: 4000,
  });

export const useCompare = (example: boolean) =>
  useQuery<Compare, ApiError>({
    queryKey: ['control', 'compare', example],
    queryFn: () => api('GET', `/match/compare${example ? '?example=1' : ''}`, Compare),
    refetchInterval: example ? false : 3000,
  });

function useControlMutation<V, T>(call: (v: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation<T, ApiError, V>({ mutationFn: call, onSettled: () => client.invalidateQueries() });
}

/** The alert leaves the screen at the tap. */
export function useAlertDone() {
  const client = useQueryClient();
  return useMutation<ControlBoard, ApiError, string, { before: ControlBoard | undefined }>({
    mutationFn: (id) => api('POST', `/alerts/${id}/done`, ControlBoard),
    ...optimistic(client, ['control', 'board'], (board: ControlBoard, id: string) => ({
      ...board,
      alerts: board.alerts.filter((a) => a.id !== id),
    })),
    onSettled: () => client.invalidateQueries(),
  });
}
export const useOverride = () =>
  useControlMutation((v: { caseId: string; ambulanceId?: string; hospitalId?: string; reason: string }) =>
    api('POST', `/cases/${v.caseId}/override`, CaseDetail, v),
  );
export const useCloseCase = () =>
  useControlMutation((v: { caseId: string; reason?: string }) =>
    v.reason
      ? api('POST', `/cases/${v.caseId}/cancel`, CaseDetail, { reason: v.reason })
      : api('POST', `/cases/${v.caseId}/received`, CaseDetail),
  );
