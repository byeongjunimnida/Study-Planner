import { removeCategory } from '../domain/category';
import { addDays } from '../domain/date';
import { eraseCells, paintHighlight, paintRed, sameCell } from '../domain/paint';
import { insertBlock, resizeRange, type BlockEdge } from '../domain/plan';
import { carryToNextDay, nextOrder } from '../domain/tasks';
import { instantiateTemplate } from '../domain/template';
import type { Category, CellLayer, CellMap, CellRange, DateKey, Day, PlanBlock, Stroke, Task, TemplateBlock } from '../domain/types';
import { commit, diffRows, enqueue, type Change } from './changes';
import { newId } from './id';
import { db as appDb, type PlannerDB } from './schema';

/** 계획을 그리는 곳: 특정 날짜 또는 기본 템플릿 */
export type PlanTarget = { date: DateKey } | 'template';

export function createRepo(db: PlannerDB) {
  const cellsOf = async (date: DateKey) => (await db.dayCells.get(date))?.cells ?? {};

  function changeCells(date: DateKey, fn: (cells: CellMap) => CellMap): Promise<Change[]> {
    return commit(db, async () => {
      const row = await db.dayCells.get(date);
      const before = row?.cells ?? {};
      const after = fn(before);
      const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
      if ([...keys].every((k) => sameCell(before[Number(k)], after[Number(k)]))) return [];
      return [{ table: 'dayCells', key: date, before: row, after: { date, cells: after } }];
    });
  }

  async function changeBlocks(
    target: PlanTarget,
    fn: <T extends TemplateBlock>(blocks: T[], make: (b: TemplateBlock, taskId: string | null) => T) => T[],
  ): Promise<Change[]> {
    return commit(db, async () => {
      if (target === 'template') {
        const before = await db.templateBlocks.toArray();
        return diffRows('templateBlocks', before, fn(before, (b) => b));
      }
      const before = await db.planBlocks.where('date').equals(target.date).toArray();
      const make = (b: TemplateBlock, taskId: string | null): PlanBlock => ({ ...b, date: target.date, taskId });
      return diffRows('planBlocks', before, fn(before, make));
    });
  }

  return {
    /** 처음 여는 날이면 만들고 기본 템플릿을 한 번 적용한다. */
    ensureDay(date: DateKey): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', db.days, db.planBlocks, db.templateBlocks, async () => {
          if (await db.days.get(date)) return;
          const day: Day = { date, createdAt: Date.now(), goalMinutes: null, goalText: '', review: '' };
          await db.days.add(day);
          await db.planBlocks.bulkAdd(instantiateTemplate(await db.templateBlocks.toArray(), date, newId));
        }),
      );
    },

    updateDay: (date: DateKey, patch: Partial<Omit<Day, 'date'>>) => db.days.update(date, patch),

    // ── 할 일 ──
    addTask(date: DateKey, fields: Pick<Task, 'text' | 'categoryId'>): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', db.tasks, async () => {
          const order = nextOrder(await db.tasks.where('date').equals(date).toArray());
          await db.tasks.add({ id: newId(), date, order, status: 'none', carried: false, ...fields });
        }),
      );
    },
    updateTask: (id: string, patch: Partial<Omit<Task, 'id'>>) => db.tasks.update(id, patch),
    deleteTask(id: string): Promise<Change[]> {
      return commit(db, async () => {
        const before = await db.tasks.get(id);
        return before ? [{ table: 'tasks', key: id, before }] : [];
      });
    },
    carryTask(id: string): Promise<boolean> {
      return enqueue(() =>
        db.transaction('rw', db.tasks, async () => {
          const task = await db.tasks.get(id);
          if (!task) return false;
          const next = await db.tasks.where('date').equals(addDays(task.date, 1)).toArray();
          const result = carryToNextDay(task, next, newId);
          if (!result) return false;
          await db.tasks.bulkPut([result.original, result.copy]);
          return true;
        }),
      );
    },

    // ── 계획 블록 ──
    addBlock(target: PlanTarget, range: CellRange, categoryId: string, label = '', taskId: string | null = null) {
      return changeBlocks(target, (blocks, make) =>
        insertBlock(blocks, make({ id: newId(), ...range, categoryId, label }, taskId), newId),
      );
    },
    setBlockLabel(target: PlanTarget, id: string, label: string) {
      return changeBlocks(target, (blocks) =>
        blocks.map((b) => (b.id === id && b.label !== label ? { ...b, label } : b)),
      );
    },
    /** 블록의 앞이나 뒤 가장자리를 옮긴다. 옆 블록은 겹친 부분만 잘린다. */
    resizeBlock(target: PlanTarget, id: string, edge: BlockEdge, cell: number) {
      return changeBlocks(target, (blocks) => {
        const block = blocks.find((b) => b.id === id);
        if (!block) return blocks;
        const range = resizeRange(block, edge, cell);
        if (range.start === block.start && range.end === block.end) return blocks;
        return insertBlock(blocks.filter((b) => b.id !== id), { ...block, ...range }, newId);
      });
    },
    removeBlocks(target: PlanTarget, ids: string[]) {
      return changeBlocks(target, (blocks) => blocks.filter((b) => !ids.includes(b.id)));
    },
    clearTemplate: () => changeBlocks('template', () => []),

    // ── 형광펜·빨간 펜 ──
    highlight: (date: DateKey, range: CellRange, categoryId: string) =>
      changeCells(date, (c) => paintHighlight(c, range, categoryId)),
    markRed: (date: DateKey, range: CellRange, item: string) => changeCells(date, (c) => paintRed(c, range, item)),
    erase: (date: DateKey, targets: number[], layer: CellLayer) => changeCells(date, (c) => eraseCells(c, targets, layer)),
    cellsOf,

    // ── 일반 펜 ──
    addStroke(stroke: Omit<Stroke, 'id' | 'createdAt'>): Promise<Change[]> {
      const row: Stroke = { ...stroke, id: newId(), createdAt: Date.now() };
      return commit(db, async () => [{ table: 'strokes', key: row.id, after: row }]);
    },
    removeStrokes(ids: string[]): Promise<Change[]> {
      return commit(db, async () => {
        const rows = (await db.strokes.bulkGet(ids)).filter((s) => s !== undefined);
        return rows.map((s) => ({ table: 'strokes' as const, key: s.id, before: s }));
      });
    },

    // ── 카테고리 ──
    addCategory(name: string, color: string): Promise<string> {
      return enqueue(() =>
        db.transaction('rw', db.categories, async () => {
          const order = (await db.categories.toArray()).reduce((m, c) => Math.max(m, c.order + 1), 0);
          const row: Category = { id: newId(), kind: 'study', name, color, order };
          await db.categories.add(row);
          return row.id;
        }),
      );
    },
    updateCategory: (id: string, patch: Pick<Category, 'name' | 'color'>) => db.categories.update(id, patch),
    deleteCategory(id: string): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', [db.categories, db.planBlocks, db.templateBlocks, db.dayCells, db.tasks], async () => {
          const before = {
            categories: await db.categories.toArray(),
            planBlocks: await db.planBlocks.where('categoryId').equals(id).toArray(),
            templateBlocks: await db.templateBlocks.toArray(),
            dayCells: await db.dayCells.toArray(),
            tasks: await db.tasks.toArray(),
          };
          const after = removeCategory(before, id);
          if (after === before) return;
          await db.categories.delete(id);
          await db.planBlocks.bulkDelete(before.planBlocks.map((b) => b.id));
          await db.templateBlocks.clear();
          await db.templateBlocks.bulkAdd(after.templateBlocks);
          await db.dayCells.bulkPut(after.dayCells.filter((d, i) => d !== before.dayCells[i]));
          await db.tasks.bulkPut(after.tasks.filter((t, i) => t !== before.tasks[i]));
        }),
      );
    },

    setSetting: (key: string, value: unknown) => db.settings.put({ key, value }),
  };
}

export const repo = createRepo(appDb);
