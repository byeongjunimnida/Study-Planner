import type { DateKey } from './types';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

const pad = (n: number) => String(n).padStart(2, '0');

/** 기기의 현지 시간 기준 날짜. 하루의 경계는 00:00. */
export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isDateKey(value: string | undefined): value is DateKey {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = parse(value);
  return !Number.isNaN(d.getTime()) && format(d) === value;
}

// 날짜 계산은 UTC로만 해서 시간대·서머타임의 영향을 받지 않게 한다.
function parse(key: DateKey): Date {
  return new Date(`${key}T00:00:00Z`);
}

function format(d: Date): DateKey {
  return d.toISOString().slice(0, 10);
}

export function addDays(key: DateKey, days: number): DateKey {
  const d = parse(key);
  d.setUTCDate(d.getUTCDate() + days);
  return format(d);
}

/** 월요일 0 ~ 일요일 6 */
export const weekdayIndex = (key: DateKey): number => (parse(key).getUTCDay() + 6) % 7;

/** 그 날짜가 속한 주의 월요일 */
export function weekStart(key: DateKey): DateKey {
  return addDays(key, -weekdayIndex(key));
}

export function weekdayLabel(key: DateKey): string {
  return WEEKDAYS[parse(key).getUTCDay()]!;
}

/** '12월 16일' */
export function formatDay(key: DateKey): string {
  const d = parse(key);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;
}

/** '12월 16일 (수)' */
export const formatDate = (key: DateKey): string => `${formatDay(key)} (${weekdayLabel(key)})`;
