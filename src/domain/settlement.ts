import { addDays } from './date';
import { addMonths, monthOf } from './month';
import { daySummary, emptySummary, sumSummaries, type Summary } from './stats';
import type { Category, CellMap, DateKey, DayCells, MonthKey } from './types';

/** 정산 하나의 이름: 월간 'm:2026-12', 연간 'y:2026' */
export const monthId = (month: MonthKey) => `m:${month}`;
export const yearId = (year: string) => `y:${year}`;
export const isYearKey = (v: string | undefined): v is string => !!v && /^\d{4}$/.test(v);
const yearOf = (month: MonthKey) => month.slice(0, 4);

export const hasRecord = (cells: CellMap) => Object.values(cells).some((c) => c.cat || c.red);

export interface DayReport {
  date: DateKey;
  cells: CellMap;
  summary: Summary;
  recorded: boolean;
}

export interface MonthReport {
  month: MonthKey;
  /** 1일부터 말일까지. 열어 보지 않은 날도 기록 없음 24시간으로 들어간다. */
  days: DayReport[];
  total: Summary;
  recordedDays: number;
}

export function monthReport(month: MonthKey, rows: DayCells[], categories: Category[]): MonthReport {
  const byDate = new Map(rows.map((r) => [r.date, r.cells]));
  const days: DayReport[] = [];
  for (let date = `${month}-01`; monthOf(date) === month; date = addDays(date, 1)) {
    const cells = byDate.get(date) ?? {};
    days.push({ date, cells, summary: daySummary(cells, categories), recorded: hasRecord(cells) });
  }
  return {
    month, days,
    total: sumSummaries(days.map((d) => d.summary)),
    recordedDays: days.filter((d) => d.recorded).length,
  };
}

export interface YearReport {
  year: string;
  /** 1월부터 12월까지. 정산하지 않은 달도 기록으로 계산한다. */
  months: MonthReport[];
  total: Summary;
  recordedDays: number;
  /** 공부를 가장 많이 한 달. 공부 기록이 없으면 null */
  bestMonth: MonthKey | null;
}

export function yearReport(year: string, rows: DayCells[], categories: Category[]): YearReport {
  const months = Array.from({ length: 12 }, (_, i) => monthReport(addMonths(`${year}-01`, i), rows, categories));
  const best = months.reduce((a, b) => (b.total.study > a.total.study ? b : a));
  return {
    year, months,
    total: months.length ? sumSummaries(months.map((m) => m.total)) : emptySummary(),
    recordedDays: months.reduce((n, m) => n + m.recordedDays, 0),
    bestMonth: best.total.study > 0 ? best.month : null,
  };
}

/** 시간이 긴 순서. 0분인 것은 뺀다. */
export function ranking(minutes: Record<string, number>): { id: string; minutes: number }[] {
  return Object.entries(minutes)
    .map(([id, m]) => ({ id, minutes: m }))
    .filter((r) => r.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
}

interface Progress {
  /** 칠한 기록이 있는 달 */
  recorded: ReadonlySet<MonthKey>;
  /** 끝까지 본 정산의 이름 */
  settled: ReadonlySet<string>;
  today: DateKey;
}

/** 달이 끝났고 기록이 있는데 정산하지 않은 달(오래된 순) */
export function pendingMonths({ recorded, settled, today }: Progress): MonthKey[] {
  const now = monthOf(today);
  return [...recorded].filter((m) => m < now && !settled.has(monthId(m))).sort();
}

/** 해가 끝났고 12월 정산까지 마친 해. 12월에 기록이 없으면 정산할 것이 없으므로 바로 보여준다. */
export function pendingYears({ recorded, settled, today }: Progress): string[] {
  const now = today.slice(0, 4);
  return [...new Set([...recorded].map(yearOf))]
    .filter((y) => y < now && !settled.has(yearId(y)) && (settled.has(monthId(`${y}-12`)) || !recorded.has(`${y}-12`)))
    .sort();
}

export interface ArchiveYear {
  year: string;
  /** 연간 정산을 열 수 있는지 */
  yearly: 'settled' | 'pending' | null;
  months: { month: MonthKey; status: 'settled' | 'pending' | 'empty' }[];
}

/** 정산 보관함: 처음 기록한 달부터 지난달까지. 최근 해가 먼저, 해 안에서는 1월부터 */
export function archive(p: Progress): ArchiveYear[] {
  const now = monthOf(p.today);
  const known = [...p.recorded, ...[...p.settled].filter((id) => id.startsWith('m:')).map((id) => id.slice(2))];
  const first = known.sort()[0];
  if (!first) return [];
  const years = new Map<string, ArchiveYear>();
  const waiting = new Set(pendingYears(p));
  for (let m = first; m < now; m = addMonths(m, 1)) {
    const year = yearOf(m);
    let entry = years.get(year);
    if (!entry) {
      entry = { year, yearly: p.settled.has(yearId(year)) ? 'settled' : waiting.has(year) ? 'pending' : null, months: [] };
      years.set(year, entry);
    }
    entry.months.push({ month: m, status: p.settled.has(monthId(m)) ? 'settled' : p.recorded.has(m) ? 'pending' : 'empty' });
  }
  return [...years.values()].reverse();
}
