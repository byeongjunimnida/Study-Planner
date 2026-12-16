import { CELL_MINUTES } from './cells';
import type { Category, DayCells, PlanBlock, Task, TemplateBlock } from './types';

export interface CategoryData {
  categories: Category[];
  planBlocks: PlanBlock[];
  templateBlocks: TemplateBlock[];
  dayCells: DayCells[];
  tasks: Task[];
}

/** 수면·여가·잡다한 것은 집계의 기준이라 지울 수 없다. */
export function canDelete(c: Category): boolean {
  return c.kind === 'study';
}

/** 모든 날짜에 형광펜으로 기록된 시간(분) */
export function categoryUsage(dayCells: DayCells[], categoryId: string): number {
  let n = 0;
  for (const d of dayCells) {
    for (const cell of Object.values(d.cells)) if (cell.t === 'hl' && cell.cat === categoryId) n++;
  }
  return n * CELL_MINUTES;
}

/**
 * 카테고리와 그 계획 블록·형광펜 기록을 지운다.
 * 할 일은 내용은 남기고 색만 뺀다. 바뀌지 않은 행은 같은 객체를 그대로 돌려준다.
 */
export function removeCategory(data: CategoryData, categoryId: string): CategoryData {
  const target = data.categories.find((c) => c.id === categoryId);
  if (!target || !canDelete(target)) return data;
  return {
    categories: data.categories.filter((c) => c.id !== categoryId),
    planBlocks: data.planBlocks.filter((b) => b.categoryId !== categoryId),
    templateBlocks: data.templateBlocks.filter((b) => b.categoryId !== categoryId),
    dayCells: data.dayCells.map((d) => {
      const entries = Object.entries(d.cells);
      const kept = entries.filter(([, c]) => !(c.t === 'hl' && c.cat === categoryId));
      return kept.length === entries.length ? d : { ...d, cells: Object.fromEntries(kept) };
    }),
    tasks: data.tasks.map((t) => (t.categoryId === categoryId ? { ...t, categoryId: null } : t)),
  };
}
