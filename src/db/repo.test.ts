import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { revert } from './changes';
import { createRepo } from './repo';
import { PlannerDB } from './schema';

const D = '2026-12-16';
let db: PlannerDB;
let repo: ReturnType<typeof createRepo>;
let n = 0;

beforeEach(() => {
  db = new PlannerDB(`test-${++n}`);
  repo = createRepo(db);
});
afterEach(() => db.delete());

const blocks = async (date = D) =>
  (await db.planBlocks.where('date').equals(date).sortBy('start')).map((b) => [b.start, b.end, b.categoryId]);

describe('저장소', () => {
  it('처음 열면 기본 카테고리와 딴짓 항목이 있다', async () => {
    expect((await db.categories.orderBy('order').toArray()).map((c) => c.kind).slice(0, 3)).toEqual(['sleep', 'leisure', 'misc']);
    expect(await db.distractions.count()).toBe(5);
  });

  it('같은 날을 동시에 열어도 템플릿은 한 번만 적용된다', async () => {
    await repo.addBlock('template', { start: 0, end: 36 }, 'sleep');
    await Promise.all([repo.ensureDay(D), repo.ensureDay(D)]);
    await repo.ensureDay(D);
    expect(await blocks()).toEqual([[0, 36, 'sleep']]);
  });

  it('템플릿을 나중에 고쳐도 이미 만든 날은 그대로, 지운 블록도 되살아나지 않는다', async () => {
    await repo.addBlock('template', { start: 0, end: 36 }, 'sleep');
    await repo.ensureDay(D);
    await repo.addBlock('template', { start: 42, end: 45 }, 'misc');
    const [b] = await db.planBlocks.toArray();
    await repo.removeBlocks({ date: D }, [b!.id]);
    await repo.ensureDay(D);
    expect(await blocks()).toEqual([]);
    await repo.ensureDay('2026-12-17');
    expect(await blocks('2026-12-17')).toEqual([[0, 36, 'sleep'], [42, 45, 'misc']]);
  });

  it('연달아 칠해도 빠지는 칸이 없다', async () => {
    await Promise.all([
      repo.highlight(D, { start: 60, end: 63 }, 'study-english'),
      repo.highlight(D, { start: 63, end: 66 }, 'study-x'),
      repo.markRed(D, { start: 65, end: 67 }, 'game'),
    ]);
    const cells = await repo.cellsOf(D);
    expect(Object.keys(cells).length).toBe(7);
    expect(cells[65]).toEqual({ cat: 'study-x', red: 'game' });
    expect(cells[66]).toEqual({ red: 'game' });
  });

  it('실행 취소와 다시 실행', async () => {
    await repo.addBlock({ date: D }, { start: 60, end: 78 }, 'study-english');
    const change = await repo.addBlock({ date: D }, { start: 66, end: 72 }, 'study-x');
    expect((await blocks()).length).toBe(3);
    await revert(db, change, 'undo');
    expect(await blocks()).toEqual([[60, 78, 'study-english']]);
    await revert(db, change, 'redo');
    expect((await blocks()).length).toBe(3);

    const paint = await repo.highlight(D, { start: 60, end: 63 }, 'study-english');
    await revert(db, paint, 'undo');
    expect(await repo.cellsOf(D)).toEqual({});
  });

  it('바뀐 게 없으면 이력에 남길 것이 없다', async () => {
    await repo.highlight(D, { start: 60, end: 63 }, 'study-english');
    expect(await repo.highlight(D, { start: 60, end: 63 }, 'study-english')).toEqual([]);
    expect(await repo.erase(D, [100], 'cat')).toEqual([]);
  });

  it('가장자리를 끌면 옆 블록은 겹친 부분만 잘리고, 한 번에 되돌아간다', async () => {
    await repo.addBlock({ date: D }, { start: 60, end: 63 }, 'study-english', '독해');
    await repo.addBlock({ date: D }, { start: 64, end: 70 }, 'misc');
    const a = (await db.planBlocks.toArray()).find((b) => b.start === 60)!;
    const change = await repo.resizeBlock({ date: D }, a.id, 'end', 66);
    expect(await blocks()).toEqual([[60, 66, 'study-english'], [66, 70, 'misc']]);
    expect((await db.planBlocks.get(a.id))?.label).toBe('독해');
    expect(await repo.resizeBlock({ date: D }, a.id, 'end', 66)).toEqual([]);
    await revert(db, change, 'undo');
    expect(await blocks()).toEqual([[60, 63, 'study-english'], [64, 70, 'misc']]);
  });

  it('할 일을 내일로 넘긴다', async () => {
    await repo.addTask(D, { text: '독해', categoryId: 'study-english' });
    const [t] = await db.tasks.toArray();
    expect(await repo.carryTask(t!.id)).toBe(true);
    expect(await repo.carryTask(t!.id)).toBe(false);
    const next = await db.tasks.where('date').equals('2026-12-17').toArray();
    expect(next.map((x) => [x.text, x.carried, x.status])).toEqual([['독해', false, 'none']]);
    // 다음날 페이지는 아직 열지 않았으므로, 나중에 열 때 템플릿이 적용된다.
    expect(await db.days.get('2026-12-17')).toBeUndefined();
  });

  it('카테고리 삭제가 모든 표에 반영되고 다시 열어도 유지된다', async () => {
    const id = 'study-english';
    await repo.addBlock('template', { start: 60, end: 66 }, id);
    await repo.ensureDay(D);
    await repo.highlight(D, { start: 60, end: 66 }, id);
    await repo.markRed(D, { start: 70, end: 71 }, 'game');
    await repo.addTask(D, { text: '독해', categoryId: id });
    await repo.deleteCategory(id);

    db.close();
    await db.open();
    expect(await db.categories.get(id)).toBeUndefined();
    expect(await db.templateBlocks.count()).toBe(0);
    expect(await blocks()).toEqual([]);
    expect(await repo.cellsOf(D)).toEqual({ 70: { red: 'game' } });
    expect((await db.tasks.toArray())[0]).toMatchObject({ text: '독해', categoryId: null });

    await repo.deleteCategory('sleep');
    expect(await db.categories.get('sleep')).toBeDefined();
  });
});
