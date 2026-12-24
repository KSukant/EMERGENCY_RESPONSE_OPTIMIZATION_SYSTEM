import type { QueryClient } from '@tanstack/react-query';

/**
 * Mutation options that change the screen at the tap and put it back if the server refuses.
 * The caller shows the server's message.
 */
export const optimistic = <T, V>(client: QueryClient, key: string[], change: (now: T, v: V) => T) => ({
  onMutate: async (v: V) => {
    await client.cancelQueries({ queryKey: key });
    const before = client.getQueryData<T>(key);
    if (before) client.setQueryData<T>(key, change(before, v));
    return { before };
  },
  onError: (_error: unknown, _v: V, context?: { before: T | undefined }) => {
    if (context?.before) client.setQueryData(key, context.before);
  },
});
