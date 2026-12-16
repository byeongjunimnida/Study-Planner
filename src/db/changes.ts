import type { PlannerDB } from './schema';

/** 실행 취소가 되는 표 */
export type UndoTable = 'tasks' | 'planBlocks' | 'templateBlocks' | 'dayCells' | 'strokes';

/** 한 행이 어떻게 바뀌었는지. before/after가 없으면 그때는 행이 없었다는 뜻. */
export interface Change {
  table: UndoTable;
  key: string;
  before?: object;
  after?: object;
}

const UNDO_TABLES: UndoTable[] = ['tasks', 'planBlocks', 'templateBlocks', 'dayCells', 'strokes'];

// 연달아 그어도 앞의 저장 결과를 읽고 이어가도록 한 줄로 세운다.
let queue: Promise<unknown> = Promise.resolve();

export function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
}

async function write(db: PlannerDB, changes: Change[], side: 'before' | 'after') {
  for (const c of changes) {
    const row = c[side];
    if (row) await db.table(c.table).put(row);
    else await db.table(c.table).delete(c.key);
  }
}

/** 바뀔 내용을 계산하고 저장한다. 실제로 저장한 변경 목록을 돌려준다. */
export function commit(db: PlannerDB, build: () => Promise<Change[]>): Promise<Change[]> {
  return enqueue(() =>
    db.transaction('rw', UNDO_TABLES, async () => {
      const changes = await build();
      await write(db, changes, 'after');
      return changes;
    }),
  );
}

export function revert(db: PlannerDB, changes: Change[], direction: 'undo' | 'redo'): Promise<void> {
  return enqueue(() =>
    db.transaction('rw', UNDO_TABLES, () =>
      write(db, direction === 'undo' ? [...changes].reverse() : changes, direction === 'undo' ? 'before' : 'after'),
    ),
  );
}

/** 목록의 전후를 비교해 바뀐 행만 뽑는다. */
export function diffRows<T extends { id: string }>(table: UndoTable, before: T[], after: T[]): Change[] {
  const old = new Map(before.map((r) => [r.id, r]));
  const now = new Map(after.map((r) => [r.id, r]));
  const changes: Change[] = [];
  for (const [id, row] of old) if (!now.has(id)) changes.push({ table, key: id, before: row });
  for (const [id, row] of now) {
    const prev = old.get(id);
    if (prev !== row) changes.push({ table, key: id, before: prev, after: row });
  }
  return changes;
}
