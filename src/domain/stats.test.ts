import { describe, expect, it } from 'vitest';
import { addDays } from './date';
import { eraseCells, paintHighlight, paintRed } from './paint';
import { daySummary, formatDuration, hasExtendedRecord, ratioBar, sumSummaries } from './stats';
import type { Category, CellMap } from './types';

const cats: Category[] = [
  { id: 'sleep', kind: 'sleep', name: '수면', color: '', order: 0 },
  { id: 'misc', kind: 'misc', name: '잡다한 것', color: '', order: 1 },
  { id: 'rest', kind: 'leisure', name: '여가', color: '', order: 2 },
  { id: 'eng', kind: 'study', name: '영어', color: '', order: 3 },
  { id: 'algo', kind: 'study', name: '알고리즘', color: '', order: 4 },
];
const r = (start: number, end: number) => ({ start, end });

describe('하루 집계', () => {
  it('공부 과목을 모두 더한다', () => {
    const c = paintHighlight(paintHighlight({}, r(60, 66), 'eng'), r(66, 69), 'algo');
    const s = daySummary(c, cats);
    expect(s.study).toBe(90);
    expect(s.byCategory).toEqual({ eng: 60, algo: 30 });
  });
  it('같은 칸을 다시 칠해도 시간은 그대로', () => {
    const c = paintHighlight(paintHighlight({}, r(60, 66), 'eng'), r(60, 66), 'eng');
    expect(daySummary(c, cats).study).toBe(60);
  });
  it('칠하지 않은 시간은 기록 없음이고 잡다한 것과 섞지 않는다', () => {
    const s = daySummary(paintHighlight({}, r(60, 66), 'misc'), cats);
    expect(s.misc).toBe(60);
    expect(s.unrecorded).toBe(1380);
    expect(daySummary({}, cats).unrecorded).toBe(1440);
  });
  it('딴짓을 항목별로 센다', () => {
    const c = paintRed(paintRed({}, r(60, 63), 'game'), r(70, 71), 'web');
    const s = daySummary(c, cats);
    expect(s.distraction).toBe(40);
    expect(s.byDistraction).toEqual({ game: 30, web: 10 });
  });
  it('형광펜 위에 딴짓이 겹치면 딴짓으로만 세고, 빨간 펜을 지우면 공부로 돌아온다', () => {
    const c = paintRed(paintHighlight({}, r(60, 66), 'eng'), r(63, 66), 'game');
    expect(daySummary(c, cats)).toMatchObject({ study: 30, distraction: 30, unrecorded: 1380 });
    expect(daySummary(eraseCells(c, [63, 64, 65], 'red'), cats)).toMatchObject({ study: 60, distraction: 0 });
  });
  it('막대는 칠한 공부·수면·여가·딴짓만으로 비율을 잡는다', () => {
    expect(ratioBar(daySummary({}, cats))).toEqual([]);
    const c = paintRed(paintHighlight(paintHighlight({}, r(60, 66), 'eng'), r(70, 80), 'misc'), r(80, 83), 'game');
    expect(ratioBar(daySummary(c, cats))).toEqual([{ key: 'study', minutes: 60 }, { key: 'distraction', minutes: 30 }]);
  });
});

describe('수면은 자정에서 나눈다', () => {
  const sleep = (...ranges: [number, number][]) =>
    ranges.reduce<CellMap>((m, [s, e]) => paintHighlight(m, r(s, e), 'sleep'), {});
  const min = (m: CellMap) => daySummary(m, cats).sleep;

  it('월 23시~화 7시 → 월 1시간, 화 7시간', () => {
    expect(min(sleep([138, 144]))).toBe(60);
    expect(min(sleep([0, 42]))).toBe(420);
  });
  it('정확히 24:00에 끝나면 그날, 00:00에 시작하면 다음 날', () => {
    expect(min(sleep([126, 144]))).toBe(180);
    expect(min(sleep([0, 1]))).toBe(10);
  });
  it('낮잠과 끊긴 수면도 칸 수만큼 더한다', () => {
    expect(min(sleep([0, 12], [13, 42], [84, 87]))).toBe((12 + 29 + 3) * 10);
  });
  it('월·연 경계에서도 각 달에 나눠 들어간다', () => {
    for (const eve of ['2026-11-30', '2026-12-31']) {
      const days: Record<string, CellMap> = { [eve]: sleep([138, 144]), [addDays(eve, 1)]: sleep([0, 42]) };
      const month = (m: string) =>
        sumSummaries(Object.entries(days).filter(([d]) => d.startsWith(m)).map(([, c]) => daySummary(c, cats))).sleep;
      expect(month(eve.slice(0, 7))).toBe(60);
      expect(month(addDays(eve, 1).slice(0, 7))).toBe(420);
    }
  });
  it('하루 숫자와 막대의 수면이 같다', () => {
    const s = daySummary(sleep([0, 42], [138, 144]), cats);
    expect(ratioBar(s).find((p) => p.key === 'sleep')?.minutes).toBe(s.sleep);
    expect(s.sleep).toBe(480);
  });
});

it('확장 시간대에 기록이 있는지', () => {
  expect(hasExtendedRecord({})).toBe(false);
  expect(hasExtendedRecord(paintHighlight({}, r(36, 40), 'sleep'))).toBe(false);
  expect(hasExtendedRecord(paintRed({}, r(35, 36), 'game'))).toBe(true);
});

it('시간 표시', () => {
  expect([390, 0, 180, 50].map(formatDuration)).toEqual(['6시간 30분', '0분', '3시간', '50분']);
});
