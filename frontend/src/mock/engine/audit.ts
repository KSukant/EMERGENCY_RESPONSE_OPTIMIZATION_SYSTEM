import type { AuditEntry } from '@/shared/api/contract-desk';
import { nextId } from './core';
import type { DemoState } from './types';

/** The activity log only ever grows. */
export function audit(s: DemoState, now: number, entry: Omit<AuditEntry, 'id' | 'at'>) {
  s.audit.push({ id: nextId(s, 'l'), at: now, ...entry });
}
