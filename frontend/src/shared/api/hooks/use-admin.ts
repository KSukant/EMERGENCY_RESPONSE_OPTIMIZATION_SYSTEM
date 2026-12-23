import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../client';
import { User, type Role } from '../contract';
import { AuditEntry, FakeReviewCard } from '../contract-desk';

export const useUsers = (q: string) =>
  useQuery<User[], ApiError>({
    queryKey: ['admin', 'users', q],
    queryFn: () => api('GET', `/users?q=${encodeURIComponent(q)}`, User.array()),
    placeholderData: (before) => before,
  });

export const useFakeReviews = () =>
  useQuery<FakeReviewCard[], ApiError>({
    queryKey: ['admin', 'reviews'],
    queryFn: () => api('GET', '/fake-reviews', FakeReviewCard.array()),
    refetchInterval: 4000,
  });

export type LogFilter = { person: string; case: string; action: string };

export const useAuditLog = (filter: LogFilter) =>
  useQuery<AuditEntry[], ApiError>({
    queryKey: ['admin', 'log', filter],
    queryFn: () => api('GET', `/audit-log?${new URLSearchParams(filter)}`, AuditEntry.array()),
    placeholderData: (before) => before,
  });

function useAdminMutation<V, T>(call: (v: V) => Promise<T>) {
  const client = useQueryClient();
  return useMutation<T, ApiError, V>({
    mutationFn: call,
    onSuccess: () => client.invalidateQueries({ queryKey: ['admin'] }),
  });
}

export type NewUser = { name: string; phone: string; password: string; role: Role; hospitalId?: string };

export const useCreateUser = () =>
  useAdminMutation((body: NewUser) => api('POST', '/users', User.array(), body));
export const useSetActive = () =>
  useAdminMutation((v: { id: string; active: boolean }) =>
    api('POST', `/users/${v.id}/active`, User.array(), { active: v.active }),
  );
export const useDecide = () =>
  useAdminMutation((v: { id: string; appeal: boolean; decision: string; note: string }) =>
    api('POST', `/fake-reviews/${v.id}/${v.appeal ? 'appeal' : 'decide'}`, FakeReviewCard.array(), v),
  );
