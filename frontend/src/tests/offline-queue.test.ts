import { describe, expect, it } from 'vitest';
import { flush, useQueue, type DriverAction } from '@/features/driver/hooks/queue';

describe('6. offline driver actions', () => {
  it('are sent later, in the order they were taken', async () => {
    const { add } = useQueue.getState();
    for (const step of ['reached', 'picked', 'arrived'] as const) add({ kind: 'status', caseId: 'c1', step });

    const offline = async () => {
      throw new TypeError('offline');
    };
    await flush(offline);
    expect(useQueue.getState().items).toHaveLength(3);

    const sent: string[] = [];
    await flush(async (a: DriverAction) => {
      if (a.kind === 'status') sent.push(a.step);
    });
    expect(sent).toEqual(['reached', 'picked', 'arrived']);
    expect(useQueue.getState().items).toHaveLength(0);
  });
});
