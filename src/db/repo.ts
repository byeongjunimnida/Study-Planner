import { BACKUP_TABLES, type Backup, type BackupRows, type BackupTable } from '../domain/backup';
import { removeCategory } from '../domain/category';
import { addDays } from '../domain/date';
import { eraseCells, paintHighlight, paintRed, pourPaint, sameCell } from '../domain/paint';
import { insertBlock, resizeRange, type BlockEdge } from '../domain/plan';
import { pickQuote } from '../domain/quote';
import type { ResetScope } from '../domain/reset';
import { carryToNextDay, nextOrder } from '../domain/tasks';
import { importTemplate } from '../domain/template';
import type { Category, CellLayer, CellMap, CellRange, DateKey, Day, MonthKey, MonthlyGoal, PlanBlock, Settlement, Stroke, Task, TemplateBlock, Week } from '../domain/types';
import { commit, diffRows, enqueue, type Change } from './changes';
import { newId } from './id';
import { db as appDb, type PlannerDB } from './schema';

const TABLE_NAMES = Object.keys(BACKUP_TABLES) as BackupTable[];

/** 계획을 그리는 곳: 특정 날짜 또는 요일별 기본 템플릿 */
export type PlanTarget = { date: DateKey } | { weekday: number };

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
      if ('weekday' in target) {
        const day = target.weekday;
        const before = await db.templateBlocks.filter((b) => b.day === day).toArray();
        return diffRows('templateBlocks', before, fn(before, (b) => ({ ...b, day })));
      }
      const before = await db.planBlocks.where('date').equals(target.date).toArray();
      const make = (b: TemplateBlock, taskId: string | null): PlanBlock => ({ ...b, date: target.date, taskId });
      return diffRows('planBlocks', before, fn(before, make));
    });
  }

  function putSettlement(id: string, patch: (now: Settlement) => Partial<Settlement>): Promise<void> {
    return enqueue(() =>
      db.transaction('rw', db.settlements, async () => {
        const now = (await db.settlements.get(id)) ?? { id, praise: '', scold: '', completedAt: null };
        await db.settlements.put({ ...now, ...patch(now) });
      }),
    );
  }

  return {
    /** 처음 여는 날이면 만든다. */
    ensureDay(date: DateKey): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', db.days, async () => {
          if (await db.days.get(date)) return;
          const day: Day = { date, createdAt: Date.now(), goalMinutes: null, goalText: '', review: '' };
          await db.days.add(day);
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
    /** 그 요일의 기본 템플릿을 빈 시간에 넣는다. 넣은 것이 없으면 빈 목록 */
    importTemplate(date: DateKey): Promise<Change[]> {
      return commit(db, async () => {
        const before = await db.planBlocks.where('date').equals(date).toArray();
        return diffRows('planBlocks', before, importTemplate(before, await db.templateBlocks.toArray(), date, newId));
      });
    },
    clearTemplate: (weekday: number) => changeBlocks({ weekday }, () => []),

    // ── 형광펜·붓·빨간 펜 ──
    highlight: (date: DateKey, range: CellRange, categoryId: string, item?: string) =>
      changeCells(date, (c) => paintHighlight(c, range, categoryId, newId(), item)),
    pour: (date: DateKey, range: CellRange, categoryId: string, item?: string) =>
      changeCells(date, (c) => pourPaint(c, range, categoryId, newId(), item)),
    markRed: (date: DateKey, range: CellRange, item: string) => changeCells(date, (c) => paintRed(c, range, item, newId())),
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

    // ── 딴짓 항목 ──
    addDistraction(name: string): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', db.distractions, async () => {
          const order = (await db.distractions.toArray()).reduce((m, d) => Math.max(m, d.order + 1), 0);
          await db.distractions.add({ id: newId(), name, order });
        }),
      );
    },
    renameDistraction: (id: string, name: string) => db.distractions.update(id, { name }),
    /** 기록에 쓰인 적이 없을 때만 지운다. 지웠으면 true */
    deleteDistraction(id: string): Promise<boolean> {
      return enqueue(() =>
        db.transaction('rw', db.distractions, db.dayCells, async () => {
          const days = await db.dayCells.toArray();
          if (days.some((d) => Object.values(d.cells).some((c) => c.red === id))) return false;
          await db.distractions.delete(id);
          return true;
        }),
      );
    },

    // ── 한 주 총평 ──
    /** 그 주를 처음 열면 명언을 하나 정해 둔다. 정해 둔 명언이 지워졌으면 다시 고른다. */
    ensureWeek(monday: DateKey): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', db.weeks, db.quotes, async () => {
          const week = await db.weeks.get(monday);
          if (week?.quoteId && (await db.quotes.get(week.quoteId))) return;
          const quoteId = pickQuote(await db.quotes.orderBy('order').toArray(), await db.weeks.toArray(), monday);
          if (week && week.quoteId === quoteId) return;
          await db.weeks.put({ monday, praise: '', reflect: '', memo: '', ...week, quoteId });
        }),
      );
    },
    updateWeek: (monday: DateKey, patch: Partial<Pick<Week, 'praise' | 'reflect' | 'memo'>>) => db.weeks.update(monday, patch),

    // ── 월간 목표 ──
    saveGoal(month: MonthKey, id: string, text: string): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', db.monthlyGoals, async () => {
          if (await db.monthlyGoals.get(id)) await db.monthlyGoals.update(id, { text });
          else if (text.trim()) {
            const order = nextOrder(await db.monthlyGoals.where('month').equals(month).toArray());
            await db.monthlyGoals.add({ id, month, order, text, result: null });
          }
        }),
      );
    },
    /** 글을 지운 채 화면을 떠나 남은 빈 목표를 정리한다. */
    pruneGoals: (month: MonthKey) =>
      enqueue(() => db.monthlyGoals.where('month').equals(month).filter((g) => !g.text.trim()).delete()),
    deleteGoal: (id: string) => enqueue(() => db.monthlyGoals.delete(id)),

    setGoalResult: (id: string, result: MonthlyGoal['result']) => enqueue(() => db.monthlyGoals.update(id, { result })),

    // ── 정산 ──
    saveSettlement: (id: string, patch: Partial<Pick<Settlement, 'praise' | 'scold'>>) => putSettlement(id, () => patch),
    /** 끝까지 보면 정산한 것으로 남긴다. 처음 본 시각은 바뀌지 않는다. */
    completeSettlement: (id: string) => putSettlement(id, (s) => (s.completedAt ? {} : { completedAt: Date.now() })),

    // ── 명언 ──
    addQuote(text: string): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', db.quotes, async () => {
          const last = await db.quotes.orderBy('order').last();
          await db.quotes.add({ id: newId(), text, order: (last?.order ?? -1) + 1 });
        }),
      );
    },
    updateQuote: (id: string, text: string) => db.quotes.update(id, { text }),
    deleteQuote: (id: string) => enqueue(() => db.quotes.delete(id)),

    // ── 백업 ──
    exportBackup(): Promise<Backup> {
      return enqueue(() =>
        db.transaction('r', TABLE_NAMES, async () => {
          const entries = await Promise.all(TABLE_NAMES.map(async (t) => [t, await db.table(t).toArray()] as const));
          return {
            app: 'study-planner' as const, version: db.verno, exportedAt: new Date().toISOString(),
            tables: Object.fromEntries(entries) as BackupRows,
          };
        }),
      );
    },
    /** 지금 데이터를 전부 백업 내용으로 바꾼다. 중간에 실패하면 원래대로 남는다. */
    importBackup(backup: Backup): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', TABLE_NAMES, async () => {
          for (const t of TABLE_NAMES) {
            await db.table(t).clear();
            await db.table(t).bulkAdd(backup.tables[t]);
          }
        }),
      );
    },

    // ── 초기화 ──
    /** 범위 안의 하루 페이지·총평·월간 목표를 모두 지운다. */
    reset({ from, to, mondays, month }: ResetScope): Promise<void> {
      return enqueue(() =>
        db.transaction('rw', [db.days, db.tasks, db.planBlocks, db.dayCells, db.strokes, db.weeks, db.monthlyGoals, db.settings], async () => {
          for (const name of ['days', 'tasks', 'planBlocks', 'dayCells']) {
            await db.table(name).where('date').between(from, to, true, true).delete();
          }
          for (const kind of ['day', 'ext']) {
            await db.strokes.where('surface').between(`${kind}:${from}`, `${kind}:${to}`, true, true).delete();
          }
          await db.strokes.where('surface').anyOf(mondays.map((m) => `week:${m}`)).delete();
          await db.weeks.bulkDelete(mondays);
          if (month) await db.monthlyGoals.where('month').equals(month).delete();
          const weekLocks = new Set(mondays.map((m) => `locks:week:${m}`));
          await db.settings
            .filter(({ key }) => weekLocks.has(key) || (key >= `locks:${from}` && key <= `locks:${to}`))
            .delete();
        }),
      );
    },

    setSetting: (key: string, value: unknown) => db.settings.put({ key, value }),
  };
}

export const repo = createRepo(appDb);
