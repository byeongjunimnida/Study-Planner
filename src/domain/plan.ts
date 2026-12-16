import { CELLS_PER_DAY } from './cells';
import type { CellRange, TemplateBlock } from './types';

/** 할 일을 시간표에 놓았을 때 처음 만들어지는 길이: 30분 */
export const DROPPED_TASK_CELLS = 3;

/** 할 일을 놓은 칸에서 30분. 자정을 넘으면 24:00에서 자른다. */
export function rangeForTask(startCell: number): CellRange {
  return { start: startCell, end: Math.min(CELLS_PER_DAY, startCell + DROPPED_TASK_CELLS) };
}

export type BlockEdge = 'start' | 'end';

/** 가장자리를 cell 경계로 옮긴 범위. 적어도 한 칸(10분)은 남는다. */
export function resizeRange({ start, end }: CellRange, edge: BlockEdge, cell: number): CellRange {
  return edge === 'start'
    ? { start: Math.max(0, Math.min(cell, end - 1)), end }
    : { start, end: Math.min(CELLS_PER_DAY, Math.max(cell, start + 1)) };
}

/** 새 블록을 넣는다. 기존 블록은 겹친 부분만 잘라낸다. */
export function insertBlock<T extends TemplateBlock>(blocks: T[], added: T, newId: () => string): T[] {
  const out: T[] = [];
  for (const b of blocks) {
    if (b.end <= added.start || b.start >= added.end) {
      out.push(b);
      continue;
    }
    const before = b.start < added.start;
    if (before) out.push({ ...b, end: added.start });
    if (b.end > added.end) out.push({ ...b, id: before ? newId() : b.id, start: added.end });
  }
  out.push(added);
  return out.sort((a, b) => a.start - b.start);
}

export function blockAt<T extends CellRange>(blocks: T[], cell: number): T | undefined {
  return blocks.find((b) => cell >= b.start && cell < b.end);
}
