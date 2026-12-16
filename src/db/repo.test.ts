import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { weekStart } from '../domain/date';
import { resetScope } from '../domain/reset';
import { revert } from './changes';
import { parseBackup } from '../domain/backup';
import { createRepo } from './repo';
import { PlannerDB } from './schema';

const D = '2026-12-16';
/** D의 요일(수) 템플릿 */
const WED = { weekday: 2 };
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

  it('새 날짜를 열어도 템플릿은 들어가지 않고, 가져오기를 눌러야 그 요일 것이 들어간다', async () => {
    await repo.addBlock(WED, { start: 0, end: 36 }, 'sleep');
    await Promise.all([repo.ensureDay(D), repo.ensureDay(D)]);
    expect(await blocks()).toEqual([]);
    const changes = await repo.importTemplate(D);
    expect(await blocks()).toEqual([[0, 36, 'sleep']]);
    expect(await repo.importTemplate(D)).toEqual([]);
    await revert(db, changes, 'undo');
    expect(await blocks()).toEqual([]);
  });

  it('템플릿을 나중에 고쳐도 이미 가져온 날은 그대로다', async () => {
    await repo.addBlock(WED, { start: 0, end: 36 }, 'sleep');
    await repo.importTemplate(D);
    await repo.addBlock(WED, { start: 42, end: 45 }, 'misc');
    expect(await blocks()).toEqual([[0, 36, 'sleep']]);
    await repo.importTemplate('2026-12-23');
    expect(await blocks('2026-12-23')).toEqual([[0, 36, 'sleep'], [42, 45, 'misc']]);
  });

  it('연달아 칠해도 빠지는 칸이 없다', async () => {
    await Promise.all([
      repo.highlight(D, { start: 60, end: 63 }, 'study-english'),
      repo.highlight(D, { start: 63, end: 66 }, 'study-x'),
      repo.markRed(D, { start: 65, end: 67 }, 'game'),
    ]);
    const cells = await repo.cellsOf(D);
    expect(Object.keys(cells).length).toBe(7);
    expect(cells[65]).toMatchObject({ cat: 'study-x', red: 'game' });
    expect(cells[63]!.catMark).toBe(cells[65]!.catMark);
    expect(cells[62]!.catMark).not.toBe(cells[63]!.catMark);
    expect(cells[66]).toMatchObject({ red: 'game' });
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
    await repo.addBlock(WED, { start: 60, end: 66 }, id);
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
    expect(await repo.cellsOf(D)).toMatchObject({ 70: { red: 'game' } });
    expect((await db.tasks.toArray())[0]).toMatchObject({ text: '독해', categoryId: null });

    await repo.deleteCategory('sleep');
    expect(await db.categories.get('sleep')).toBeDefined();
  });
});

describe('주 총평·목표·명언 저장', () => {
  it('기본 명언은 겹치지 않는 365개', async () => {
    const rows = await db.quotes.toArray();
    expect(rows).toHaveLength(365);
    expect(new Set(rows.map((q) => q.text)).size).toBe(365);
  });

  it('주마다 명언이 정해지고, 다시 열어도 그대로이며, 지워지면 다시 고른다', async () => {
    await Promise.all([repo.ensureWeek('2026-12-14'), repo.ensureWeek('2026-12-14')]);
    await repo.updateWeek('2026-12-14', { praise: '꾸준했다' });
    const first = (await db.weeks.get('2026-12-14'))!;
    await repo.ensureWeek('2026-12-21');
    expect((await db.weeks.get('2026-12-21'))!.quoteId).not.toBe(first.quoteId);
    await repo.ensureWeek('2026-12-14');
    expect(await db.weeks.get('2026-12-14')).toEqual(first);
    await repo.deleteQuote(first.quoteId!);
    await repo.ensureWeek('2026-12-14');
    const again = (await db.weeks.get('2026-12-14'))!;
    expect(again.praise).toBe('꾸준했다');
    expect(again.quoteId).not.toBe(first.quoteId);
  });

  it('월간 목표는 글이 있을 때만 만들고 순서를 지킨다', async () => {
    await repo.saveGoal('2026-12', 'a', '  ');
    await repo.saveGoal('2026-12', 'b', '단어');
    await repo.saveGoal('2026-12', 'c', '기출');
    await repo.saveGoal('2026-12', 'b', '단어 1000개');
    const rows = await db.monthlyGoals.where('month').equals('2026-12').sortBy('order');
    expect(rows.map((g) => g.text)).toEqual(['단어 1000개', '기출']);
  });

  it('기록에 쓰인 딴짓 항목은 지우지 않는다', async () => {
    await repo.markRed(D, { start: 60, end: 61 }, 'game');
    expect(await repo.deleteDistraction('game')).toBe(false);
    expect(await repo.deleteDistraction('webtoon')).toBe(true);
    expect(await db.distractions.count()).toBe(4);
  });

  it('백업을 가져오면 전부 그 내용으로 바뀐다', async () => {
    await repo.ensureDay(D);
    await repo.highlight(D, { start: 60, end: 66 }, 'study-english');
    await repo.addStroke({ surface: `day:${D}`, width: 'thin', color: '#000', points: [1, 2, 0.5] });
    const text = JSON.stringify(await repo.exportBackup());
    const other = new PlannerDB(`test-other-${n}`);
    const target = createRepo(other);
    await target.ensureDay('2026-01-01');
    await target.importBackup(parseBackup(text, other.verno));
    expect(await other.days.toArray()).toEqual(await db.days.toArray());
    expect(await target.cellsOf(D)).toEqual(await repo.cellsOf(D));
    expect(await other.strokes.count()).toBe(1);
    expect(await other.quotes.count()).toBe(365);
    await other.delete();
  });

  it('가져오기가 중간에 실패하면 원래 데이터가 남는다', async () => {
    await repo.ensureDay(D);
    const backup = await repo.exportBackup();
    backup.tables.quotes.push(backup.tables.quotes[0]!);
    backup.tables.days = [];
    await expect(repo.importBackup(backup)).rejects.toThrow();
    expect(await db.days.count()).toBe(1);
    expect(await db.quotes.count()).toBe(365);
  });
});

describe('정산', () => {
  it('글과 정산한 시각이 서로 지우지 않고, 처음 정산한 시각이 남는다', async () => {
    await repo.saveSettlement('m:2026-11', { praise: '잘함' });
    expect((await db.settlements.get('m:2026-11'))?.completedAt).toBeNull();
    await repo.completeSettlement('m:2026-11');
    const at = (await db.settlements.get('m:2026-11'))!.completedAt;
    expect(at).toBeTypeOf('number');
    await repo.saveSettlement('m:2026-11', { scold: '딴짓' });
    await repo.completeSettlement('m:2026-11');
    expect(await db.settlements.get('m:2026-11')).toEqual({ id: 'm:2026-11', praise: '잘함', scold: '딴짓', completedAt: at });
  });
  it('목표 결과를 남긴다', async () => {
    await repo.saveGoal('2026-11', 'g', '단어');
    await repo.setGoalResult('g', 'partial');
    expect((await db.monthlyGoals.get('g'))?.result).toBe('partial');
  });
});

describe('요일별 템플릿과 초기화', () => {
  const r = { start: 60, end: 66 };
  const counts = async () => [
    await db.days.count(), await db.dayCells.count(), await db.tasks.count(), await db.strokes.count(),
    await db.weeks.count(), await db.monthlyGoals.count(),
  ];
  it('요일마다 따로 그리고 따로 지운다', async () => {
    await repo.addBlock(WED, r, 'misc');
    await repo.addBlock({ weekday: 3 }, r, 'sleep');
    await repo.clearTemplate(2);
    await repo.importTemplate(D);
    await repo.importTemplate('2026-12-17');
    expect([await blocks(D), await blocks('2026-12-17')]).toEqual([[], [[60, 66, 'sleep']]]);
  });

  it('이번 주만, 이번 달만 지우고 템플릿은 남는다', async () => {
    const stroke = { width: 'thin' as const, color: '#000', points: [1, 1, 1] };
    for (const d of ['2026-11-30', '2026-12-13', D]) {
      await repo.ensureDay(d);
      await repo.highlight(d, r, 'study-english');
      await repo.addTask(d, { text: '독해', categoryId: null });
      await repo.addStroke({ ...stroke, surface: `day:${d}` });
      await repo.setSetting(`locks:${d}`, { plan: true });
      await repo.ensureWeek(weekStart(d));
      await repo.addStroke({ ...stroke, surface: `week:${weekStart(d)}` });
    }
    await repo.saveGoal('2026-12', 'g', '목표');
    await repo.setSetting('lastCategory', 'x');
    await repo.addBlock(WED, r, 'misc');
    expect(await counts()).toEqual([3, 3, 3, 6, 3, 1]);

    await repo.reset(resetScope('week', D));
    expect(await counts()).toEqual([2, 2, 2, 4, 2, 1]);
    expect((await db.settings.toArray()).map((s) => s.key).sort()).toEqual(['lastCategory', 'locks:2026-11-30', 'locks:2026-12-13']);
    await repo.ensureDay(D);
    await repo.importTemplate(D);
    expect(await blocks(D)).toEqual([[60, 66, 'misc']]);

    // 11월 30일은 다른 달이라 그날의 기록도, 걸친 주의 총평도 남는다.
    await repo.reset(resetScope('month', D));
    expect(await counts()).toEqual([1, 1, 1, 2, 1, 0]);
    expect(await db.days.get('2026-11-30')).toBeDefined();
    expect(await db.templateBlocks.count()).toBe(1);
  });
});
