import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../client';
import { DriverState, Ok, type Position } from '../contract';
import { optimistic } from '../optimistic';

/** Asking also tells the server that a real driver screen is open. */
export const useDriverState = () =>
  useQuery<DriverState, ApiError>({
    queryKey: ['driver'],
    queryFn: () => api('GET', '/ambulances/me', DriverState),
    refetchInterval: 2000,
    refetchIntervalInBackground: true,
  });

function useDriverMutation<V>(
  call: (v: V) => Promise<DriverState>,
  change: (d: DriverState, v: V) => DriverState = (d) => d,
) {
  const client = useQueryClient();
  return useMutation<DriverState, ApiError, V, { before: DriverState | undefined }>({
    mutationFn: call,
    ...optimistic(client, ['driver'], change),
    onSuccess: (d) => client.setQueryData(['driver'], d),
    onSettled: () => client.invalidateQueries({ queryKey: ['driver'] }),
  });
}

export const useDuty = () =>
  useDriverMutation(
    (onDuty: boolean) => api('POST', '/ambulances/me/duty', DriverState, { onDuty }),
    (d, onDuty) => ({ ...d, ambulance: { ...d.ambulance, onDuty } }),
  );

export const useOffer = () =>
  useDriverMutation((v: { id: string; answer: 'accept' | 'reject'; reason?: string }) =>
    api('POST', `/offers/${v.id}/${v.answer}`, DriverState, { reason: v.reason }),
  );

export const sendPosition = (body: { source: 'sim' | 'gps'; position?: Position; heading?: number }) =>
  api('POST', '/ambulances/me/position', Ok, body);
