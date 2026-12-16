import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { expect, it } from 'vitest';
import { PlannerDB } from './schema';

const V1 = {
  categories: 'id, order', distractions: 'id, order', days: 'date', tasks: 'id, date',
  planBlocks: 'id, date, categoryId', dayCells: 'date', strokes: 'id, surface', templateBlocks: 'id', settings: 'key',
};
const cat = (id: string, kind: string, name: string, order: number) => ({ id, kind, name, color: '#fff', order });

it('첫 버전에서 쓴 기록이 그대로 옮겨진다', async () => {
  const old = new Dexie('upgrade-test');
  old.version(1).stores(V1);
  await old.table('categories').bulkAdd([
    cat('sleep', 'sleep', '수면', 0), cat('misc', 'misc', '잡다한 것', 1), cat('leisure', 'leisure', '여가', 2),
    cat('study-algorithm', 'study', '알고리즘', 3), cat('study-english', 'study', '영어', 4), cat('study-major', 'study', '전공', 5),
  ]);
  await old.table('dayCells').add({
    date: '2026-12-16',
    cells: { 60: { t: 'hl', cat: 'study-major' }, 61: { t: 'red', item: 'game' } },
  });
  await old.table('tasks').add({ id: 't', date: '2026-12-16', order: 0, text: '독해', categoryId: 'study-english', estMinutes: 60, status: 'done', carried: false });
  await old.table('strokes').add({ id: 's', surface: 'day:2026-12-16', points: [1, 2, 0.5] });
  await old.table('templateBlocks').bulkAdd([
    { id: 'a', start: 0, end: 30, categoryId: 'sleep', label: '' },
    { id: 'b', start: 30, end: 42, categoryId: 'sleep', label: '' },
  ]);
  old.close();

  const db = new PlannerDB('upgrade-test');
  expect((await db.dayCells.get('2026-12-16'))?.cells).toEqual({ 60: { cat: 'study-major' }, 61: { red: 'game' } });
  expect(await db.tasks.get('t')).toEqual({ id: 't', date: '2026-12-16', order: 0, text: '독해', categoryId: 'study-english', status: 'done', carried: false });
  expect(await db.strokes.count()).toBe(1);
  expect((await db.templateBlocks.toArray()).map((b) => [b.id, b.day, b.start, b.end])).toEqual(
    [0, 1, 2, 3, 4, 5, 6].map((day) => [`b-${day}`, day, 36, 42]),
  );
  // 쓴 적 있는 '전공'은 남고, 쓴 적 없는 '알고리즘'만 지워진다.
  expect((await db.categories.orderBy('order').toArray()).map((c) => c.name)).toEqual(['수면', '여가', '생활', '영어', '전공']);
  await db.delete();
});
