import type { DateKey, Quote, Week } from './types';

/**
 * 그 주에 보여줄 명언. 가장 적게 나온 것 중에서 고르므로, 모두 한 번씩 나올 때까지 겹치지 않는다.
 * 같은 주에는 늘 같은 것을 고른다.
 */
export function pickQuote(quotes: Quote[], weeks: Week[], monday: DateKey): string | null {
  const used = new Map<string, number>(quotes.map((q) => [q.id, 0]));
  for (const w of weeks) {
    if (w.monday !== monday && w.quoteId && used.has(w.quoteId)) used.set(w.quoteId, used.get(w.quoteId)! + 1);
  }
  const least = Math.min(...used.values());
  const pool = quotes.filter((q) => used.get(q.id) === least);
  let seed = 7;
  for (const ch of monday) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[seed % pool.length]?.id ?? null;
}
