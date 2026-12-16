import { CELL_MINUTES, CELLS_PER_DAY } from './cells';
import type { CellRange, TemplateBlock } from './types';

/** 계획 블록 최소 길이: 30분 */
export const MIN_PLAN_CELLS = 3;

/** 30분보다 짧으면 뒤로 늘리고, 자정을 넘으면 시작을 앞당긴다. */
export function normalizePlanRange({ start, end }: CellRange): CellRange {
  const s = Math.max(0, start);
  let e = Math.min(CELLS_PER_DAY, end);
  if (e - s >= MIN_PLAN_CELLS) return { start: s, end: e };
  e = Math.min(CELLS_PER_DAY, s + MIN_PLAN_CELLS);
  return { start: Math.min(s, e - MIN_PLAN_CELLS), end: e };
}

/** 할 일을 놓은 칸에서 예상 시간만큼의 범위. 10분 단위로 올림, 없으면 30분. */
export function rangeForTask(startCell: number, estMinutes: number | null): CellRange {
  const cells = Math.max(MIN_PLAN_CELLS, Math.ceil((estMinutes ?? 0) / CELL_MINUTES));
  return normalizePlanRange({ start: startCell, end: startCell + cells });
}

/**
 * 새 블록을 넣는다. 기존 블록은 겹친 부분만 잘라내고,
 * 남은 조각이 30분 미만이면 지운다.
 */
export function insertBlock<T extends TemplateBlock>(blocks: T[], added: T, newId: () => string): T[] {
  const out: T[] = [];
  for (const b of blocks) {
    if (b.end <= added.start || b.start >= added.end) {
      out.push(b);
      continue;
    }
    let idUsed = false;
    const keep = (start: number, end: number) => {
      if (end - start < MIN_PLAN_CELLS) return;
      out.push({ ...b, id: idUsed ? newId() : b.id, start, end });
      idUsed = true;
    };
    keep(b.start, added.start);
    keep(added.end, b.end);
  }
  out.push(added);
  return out.sort((a, b) => a.start - b.start);
}

export function blockAt<T extends CellRange>(blocks: T[], cell: number): T | undefined {
  return blocks.find((b) => cell >= b.start && cell < b.end);
}
