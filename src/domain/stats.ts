import { CELL_MINUTES, CELLS_PER_DAY, EXTENDED_END } from './cells';
import type { Category, CategoryKind, CellMap } from './types';

/** 모든 값은 분 단위. 그날 00:00~24:00의 칸만 센다(수면도 자정에서 나뉜다). */
export interface Summary {
  study: number;
  sleep: number;
  leisure: number;
  misc: number;
  distraction: number;
  /** 아무것도 칠하지 않은 시간. 잡다한 것과 섞지 않는다. */
  unrecorded: number;
  byCategory: Record<string, number>;
  byDistraction: Record<string, number>;
}

export function emptySummary(): Summary {
  return {
    study: 0, sleep: 0, leisure: 0, misc: 0, distraction: 0, unrecorded: 0,
    byCategory: {}, byDistraction: {},
  };
}

export function daySummary(cells: CellMap, categories: Category[]): Summary {
  const kinds = new Map<string, CategoryKind>(categories.map((c) => [c.id, c.kind]));
  const s = emptySummary();
  for (let i = 0; i < CELLS_PER_DAY; i++) {
    const cell = cells[i];
    // 형광펜 위에 딴짓이 겹치면 딴짓으로만 센다.
    if (cell?.red) {
      s.distraction += CELL_MINUTES;
      s.byDistraction[cell.red] = (s.byDistraction[cell.red] ?? 0) + CELL_MINUTES;
      continue;
    }
    const kind = cell?.cat ? kinds.get(cell.cat) : undefined;
    if (!cell?.cat || !kind) {
      s.unrecorded += CELL_MINUTES;
      continue;
    }
    s[kind] += CELL_MINUTES;
    s.byCategory[cell.cat] = (s.byCategory[cell.cat] ?? 0) + CELL_MINUTES;
  }
  return s;
}

/** 여러 날의 합계 */
export function sumSummaries(list: Summary[]): Summary {
  const total = emptySummary();
  const merge = (into: Record<string, number>, from: Record<string, number>) => {
    for (const [k, v] of Object.entries(from)) into[k] = (into[k] ?? 0) + v;
  };
  for (const s of list) {
    total.study += s.study;
    total.sleep += s.sleep;
    total.leisure += s.leisure;
    total.misc += s.misc;
    total.distraction += s.distraction;
    total.unrecorded += s.unrecorded;
    merge(total.byCategory, s.byCategory);
    merge(total.byDistraction, s.byDistraction);
  }
  return total;
}

export type RatioKey = 'study' | 'sleep' | 'leisure' | 'distraction';

/** 비율 막대의 조각. 칠한 공부·수면·여가·딴짓 시간의 합을 전체로 본다. */
export function ratioBar(s: Summary): { key: RatioKey; minutes: number }[] {
  const order: RatioKey[] = ['study', 'sleep', 'leisure', 'distraction'];
  return order.map((key) => ({ key, minutes: s[key] })).filter((p) => p.minutes > 0);
}

/** 확장 시간대(00:00~06:00)에 칠한 기록이 있는지. 계획 블록은 세지 않는다. */
export function hasExtendedRecord(cells: CellMap): boolean {
  for (let i = 0; i < EXTENDED_END; i++) if (cells[i]) return true;
  return false;
}

/** 390 → '6시간 30분', 180 → '3시간', 0 → '0분' */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}시간 ${m}분`;
  return h ? `${h}시간` : `${m}분`;
}
