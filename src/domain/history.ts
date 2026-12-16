/** 실행 취소 / 다시 실행 이력 */
export interface History<T> {
  past: T[];
  future: T[];
}

export const HISTORY_LIMIT = 200;

export function emptyHistory<T>(): History<T> {
  return { past: [], future: [] };
}

export function push<T>(h: History<T>, entry: T): History<T> {
  return { past: [...h.past, entry].slice(-HISTORY_LIMIT), future: [] };
}

export function undo<T>(h: History<T>): { history: History<T>; entry: T | null } {
  const entry = h.past[h.past.length - 1];
  if (entry === undefined) return { history: h, entry: null };
  return { history: { past: h.past.slice(0, -1), future: [entry, ...h.future] }, entry };
}

export function redo<T>(h: History<T>): { history: History<T>; entry: T | null } {
  const entry = h.future[0];
  if (entry === undefined) return { history: h, entry: null };
  return { history: { past: [...h.past, entry], future: h.future.slice(1) }, entry };
}
