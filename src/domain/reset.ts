import { addDays, weekStart } from './date';
import { addMonths, monthOf } from './month';
import type { DateKey, MonthKey } from './types';

export type ResetPeriod = 'week' | 'month';

export interface ResetScope {
  /** 지울 하루 페이지(양 끝 포함) */
  from: DateKey;
  to: DateKey;
  /** 지울 총평의 월요일들 */
  mondays: DateKey[];
  /** 월간 목표를 지울 달 */
  month: MonthKey | null;
}

/** 오늘이 속한 주나 달의 초기화 범위. 다른 달과 걸친 주의 총평은 달 초기화에서 남긴다. */
export function resetScope(period: ResetPeriod, today: DateKey): ResetScope {
  if (period === 'week') {
    const monday = weekStart(today);
    return { from: monday, to: addDays(monday, 6), mondays: [monday], month: null };
  }
  const month = monthOf(today);
  const from = `${month}-01`;
  const to = addDays(`${addMonths(month, 1)}-01`, -1);
  const mondays: DateKey[] = [];
  for (let d = weekStart(from); d <= to; d = addDays(d, 7)) if (d >= from && addDays(d, 6) <= to) mondays.push(d);
  return { from, to, mondays, month };
}
