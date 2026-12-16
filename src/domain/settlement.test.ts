import { describe, expect, it } from 'vitest';
import { archive, monthReport, pendingMonths, pendingYears, ranking, yearReport } from './settlement';
import type { Category, CellMap, DayCells } from './types';

const cat = (id: string, kind: Category['kind']): Category => ({ id, kind, name: id, color: '#000', order: 0 });
const categories = [cat('eng', 'study'), cat('sleep', 'sleep'), cat('misc', 'misc')];
const fill = (start: number, end: number, cell: CellMap[number]): CellMap =>
  Object.fromEntries(Array.from({ length: end - start }, (_, i) => [start + i, cell]));
const day = (date: string, cells: CellMap): DayCells => ({ date, cells });

describe('월간 정산', () => {
  const rows = [
    // 11월 30일 밤 11시부터 12월 1일 아침 7시까지 수면
    day('2026-11-30', fill(138, 144, { cat: 'sleep' })),
    day('2026-12-01', { ...fill(0, 42, { cat: 'sleep' }), ...fill(60, 72, { cat: 'eng' }), ...fill(66, 69, { cat: 'eng', red: 'game' }) }),
    day('2026-12-02', {}),
    day('2026-12-31', fill(60, 66, { cat: 'misc' })),
  ];
  const r = monthReport('2026-12', rows, categories);

  it('말일까지 모든 날이 들어가고, 열어 본 적 없는 날은 기록 없음이다', () => {
    expect(r.days).toHaveLength(31);
    expect(r.recordedDays).toBe(2);
    const t = r.total;
    expect(t.study + t.sleep + t.leisure + t.misc + t.distraction + t.unrecorded).toBe(31 * 1440);
  });
  it('수면은 달의 경계(자정)에서 나뉜다', () => {
    expect(r.total.sleep).toBe(420);
    expect(monthReport('2026-11', rows, categories).total.sleep).toBe(60);
  });
  it('겹친 칸은 딴짓으로만 센다', () => {
    expect([r.total.study, r.total.distraction, r.total.byDistraction.game, r.total.byCategory.eng]).toEqual([90, 30, 30, 90]);
  });
  it('윤년 2월', () => expect(monthReport('2028-02', [], categories).days).toHaveLength(29));
  it('기록이 없는 달', () => expect(monthReport('2026-10', rows, categories).recordedDays).toBe(0));
});

it('연간 정산은 12개월을 모두 포함하고 가장 많이 한 달을 찾는다', () => {
  const y = yearReport('2026', [
    day('2025-12-31', fill(60, 120, { cat: 'eng' })), day('2026-03-02', fill(60, 72, { cat: 'eng' })),
    day('2026-07-02', fill(60, 78, { cat: 'eng' })), day('2027-01-01', fill(60, 120, { cat: 'eng' })),
  ], categories);
  expect(y.months).toHaveLength(12);
  expect([y.total.study, y.bestMonth, y.recordedDays]).toEqual([300, '2026-07', 2]);
  expect(yearReport('2024', [], categories).bestMonth).toBeNull();
});

it('딴짓 순위는 긴 순서, 0분은 뺀다', () => {
  expect(ranking({ a: 10, b: 60, c: 0 })).toEqual([{ id: 'b', minutes: 60 }, { id: 'a', minutes: 10 }]);
});

describe('정산할 달과 보관함', () => {
  const recorded = new Set(['2026-10', '2026-12', '2027-01']);
  it('끝난 달 중 기록이 있고 정산하지 않은 달만, 이번 달은 빼고', () => {
    expect(pendingMonths({ recorded, settled: new Set(), today: '2026-12-31' })).toEqual(['2026-10']);
    expect(pendingMonths({ recorded, settled: new Set(['m:2026-10']), today: '2027-01-01' })).toEqual(['2026-12']);
  });
  it('연간 정산은 해가 끝나고 12월을 정산한 뒤에', () => {
    const at = (settled: string[], today: string, rec = recorded) => pendingYears({ recorded: rec, settled: new Set(settled), today });
    expect(at(['m:2026-12'], '2026-12-31')).toEqual([]);
    expect(at([], '2027-01-05')).toEqual([]);
    expect(at(['m:2026-12'], '2027-01-05')).toEqual(['2026']);
    expect(at(['m:2026-12', 'y:2026'], '2027-01-05')).toEqual([]);
    expect(at([], '2027-01-05', new Set(['2026-10']))).toEqual(['2026']);
  });
  it('보관함은 최근 해부터, 기록 없는 달도 자리를 둔다', () => {
    expect(archive({ recorded, settled: new Set(['m:2026-10', 'm:2026-12']), today: '2027-02-01' })).toEqual([
      { year: '2027', yearly: null, months: [{ month: '2027-01', status: 'pending' }] },
      { year: '2026', yearly: 'pending', months: [
        { month: '2026-10', status: 'settled' }, { month: '2026-11', status: 'empty' }, { month: '2026-12', status: 'settled' },
      ] },
    ]);
    expect(archive({ recorded: new Set(), settled: new Set(), today: '2027-02-01' })).toEqual([]);
  });
});
