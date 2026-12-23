/** Who goes to whom when several people wait: the cheapest total, found exactly. */

export type MatchCase = { id: string; critical: boolean; waited: number };

const CRITICAL_WEIGHT = 3;
/** Minutes, far above any real drive: the price of staying in the queue. */
const UNSERVED = 1_000;
const BLOCKED = 1_000_000;

export const pairKey = (caseId: string, ambulanceId: string) => `${caseId}|${ambulanceId}`;

/** The Hungarian method: the cheapest column for every row, each column used once. */
function assign(cost: number[][]): number[] {
  const rows = cost.length;
  const cols = cost[0].length;
  const u = Array<number>(rows + 1).fill(0);
  const v = Array<number>(cols + 1).fill(0);
  const owner = Array<number>(cols + 1).fill(0);
  const came = Array<number>(cols + 1).fill(0);
  for (let row = 1; row <= rows; row++) {
    owner[0] = row;
    let col = 0;
    const least = Array<number>(cols + 1).fill(Infinity);
    const used = Array<boolean>(cols + 1).fill(false);
    do {
      used[col] = true;
      const at = owner[col];
      let step = Infinity;
      let next = 0;
      for (let j = 1; j <= cols; j++) {
        if (used[j]) continue;
        const slack = cost[at - 1][j - 1] - u[at] - v[j];
        if (slack < least[j]) {
          least[j] = slack;
          came[j] = col;
        }
        if (least[j] < step) {
          step = least[j];
          next = j;
        }
      }
      for (let j = 0; j <= cols; j++) {
        if (used[j]) {
          u[owner[j]] += step;
          v[j] -= step;
        } else least[j] -= step;
      }
      col = next;
    } while (owner[col] !== 0);
    do {
      owner[col] = owner[came[col]];
      col = came[col];
    } while (col);
  }
  const result = Array<number>(rows).fill(-1);
  for (let j = 1; j <= cols; j++) if (owner[j]) result[owner[j] - 1] = j - 1;
  return result;
}

/**
 * `minutes` holds only the pairs that are possible. Returns the ambulance for each case, or null if it
 * must wait. Every case also has its own queue place, so a critical patient is never dropped to save cost.
 */
export function match(
  cases: MatchCase[],
  ambulances: string[],
  minutes: Record<string, number>,
): Record<string, string | null> {
  if (!cases.length) return {};
  const cost = cases.map((c, i) => {
    const weight = c.critical ? CRITICAL_WEIGHT : 1;
    return [
      ...ambulances.map((a) => {
        const time = minutes[pairKey(c.id, a)];
        return time === undefined ? BLOCKED : weight * time;
      }),
      ...cases.map((_, j) => (i === j ? weight * (UNSERVED + c.waited) : BLOCKED)),
    ];
  });
  return Object.fromEntries(assign(cost).map((col, i) => [cases[i].id, ambulances[col] ?? null]));
}

/** The simple way, for comparison: each case in turn takes whatever is closest and still free. */
export function nearestFirst(cases: MatchCase[], ambulances: string[], minutes: Record<string, number>) {
  const taken = new Set<string>();
  return Object.fromEntries(
    cases.map((c) => {
      const time = (a: string) => minutes[pairKey(c.id, a)] ?? Infinity;
      const best = ambulances
        .filter((a) => !taken.has(a) && time(a) < Infinity)
        .sort((a, b) => time(a) - time(b))[0];
      if (best) taken.add(best);
      return [c.id, best ?? null];
    }),
  );
}
