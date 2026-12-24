import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../client';
import { Case, CaseDetail, LiveView, ShareLink, type CaseExtras, type SosRequest } from '../contract';

/** Events keep these fresh; the interval covers a missed one and moves the minutes on. */
const EVERY = 3000;

export const useCase = (id: string | null | undefined) =>
  useQuery<CaseDetail, ApiError>({
    queryKey: ['case', id],
    queryFn: () => api('GET', `/cases/${id}`, CaseDetail),
    enabled: !!id,
    refetchInterval: EVERY,
  });

export const useMyCases = () =>
  useQuery<Case[], ApiError>({
    queryKey: ['cases'],
    queryFn: () => api('GET', '/cases', Case.array()),
    refetchInterval: EVERY,
  });

export const useLiveView = (token: string) =>
  useQuery<LiveView, ApiError>({
    queryKey: ['live', token],
    queryFn: () => api('GET', `/live/${encodeURIComponent(token)}`, LiveView),
    refetchInterval: (q) =>
      q.state.data?.state === 'closed' || ['link_closed', 'not_found'].includes(q.state.error?.code ?? '')
        ? false
        : 2000,
  });

function useCaseMutation<V>(call: (v: V) => Promise<CaseDetail>) {
  const client = useQueryClient();
  return useMutation<CaseDetail, ApiError, V>({
    mutationFn: call,
    onSuccess: (c) => {
      client.setQueryData(['case', c.id], c);
      void client.invalidateQueries({ queryKey: ['cases'] });
    },
  });
}

export const useSendSos = () =>
  useCaseMutation((body: SosRequest) => api('POST', '/cases', CaseDetail, body));
export const useCancelCase = (id: string) =>
  useCaseMutation((reason: string) => api('POST', `/cases/${id}/cancel`, CaseDetail, { reason }));
export const useUpdateCase = (id: string) =>
  useCaseMutation((extras: CaseExtras) => api('PATCH', `/cases/${id}`, CaseDetail, extras));
export const useShare = (id: string) =>
  useMutation({ mutationFn: () => api('POST', `/cases/${id}/share`, ShareLink) });
