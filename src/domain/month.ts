import { addDays, isDateKey, weekStart } from './date';
import type { DateKey, MonthKey } from './types';

export const monthOf = (date: DateKey): MonthKey => date.slice(0, 7);
export const isMonthKey = (v: string | undefined): v is MonthKey => !!v && isDateKey(`${v}-01`);

export function addMonths(month: MonthKey, n: number): MonthKey {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + n;
  return `${String(Math.floor(index / 12)).padStart(4, '0')}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** '2026년 12월' */
export const formatMonth = (month: MonthKey) => `${Number(month.slice(0, 4))}년 ${Number(month.slice(5))}월`;

/** 월요일부터 시작하는 달력. 다른 달의 자리는 null */
export function monthGrid(month: MonthKey): (DateKey | null)[][] {
  const weeks: (DateKey | null)[][] = [];
  for (let d = weekStart(`${month}-01`); monthOf(d) <= month; d = addDays(d, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(d, i)).map((x) => (monthOf(x) === month ? x : null)));
  }
  return weeks;
}

/** 공부량 5단계: 0 / 2시간 미만 / 4시간 미만 / 6시간 미만 / 6시간 이상 */
export function studyLevel(minutes: number): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) return 0;
  if (minutes < 120) return 1;
  if (minutes < 240) return 2;
  return minutes < 360 ? 3 : 4;
}
