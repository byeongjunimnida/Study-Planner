import { describe, expect, it } from 'vitest';
import { blockAt, insertBlock, normalizePlanRange, rangeForTask } from './plan';
import type { TemplateBlock } from './types';

const b = (id: string, start: number, end: number): TemplateBlock => ({ id, start, end, categoryId: 'c', label: id });
const ids = () => { let n = 0; return () => `new${++n}`; };
const shape = (list: TemplateBlock[]) => list.map((x) => [x.label, x.start, x.end]);

describe('계획 블록 길이', () => {
  it('짧게 그으면 30분으로 늘린다', () => {
    expect(normalizePlanRange({ start: 54, end: 55 })).toEqual({ start: 54, end: 57 });
    expect(normalizePlanRange({ start: 54, end: 60 })).toEqual({ start: 54, end: 60 });
  });
  it('자정 직전이면 시작을 앞당긴다', () => {
    expect(normalizePlanRange({ start: 143, end: 144 })).toEqual({ start: 141, end: 144 });
  });
  it.each([[10, 3], [30, 3], [45, 5], [90, 9], [null, 3], [0, 3]])('예상 %s분 → %i칸', (min, cells) => {
    expect(rangeForTask(60, min)).toEqual({ start: 60, end: 60 + cells });
  });
  it('할 일도 24:00에서 잘린다', () => {
    expect(rangeForTask(138, 120)).toEqual({ start: 138, end: 144 });
    expect(rangeForTask(143, 60)).toEqual({ start: 141, end: 144 });
  });
});

describe('계획 블록 겹침', () => {
  it('뒤쪽이 겹치면 앞만 남는다', () => {
    expect(shape(insertBlock([b('a', 60, 72)], b('n', 66, 78), ids()))).toEqual([['a', 60, 66], ['n', 66, 78]]);
  });
  it('앞쪽이 겹치면 뒤만 남는다', () => {
    expect(shape(insertBlock([b('a', 60, 72)], b('n', 54, 66), ids()))).toEqual([['n', 54, 66], ['a', 66, 72]]);
  });
  it('가운데면 둘로 나뉘고 id가 겹치지 않는다', () => {
    const out = insertBlock([b('a', 60, 78)], b('n', 66, 72), ids());
    expect(shape(out)).toEqual([['a', 60, 66], ['n', 66, 72], ['a', 72, 78]]);
    expect(new Set(out.map((x) => x.id)).size).toBe(3);
  });
  it('완전히 덮이면 사라진다', () => {
    expect(shape(insertBlock([b('a', 60, 66)], b('n', 54, 72), ids()))).toEqual([['n', 54, 72]]);
  });
  it('남은 조각이 20분이면 지우고 30분이면 둔다', () => {
    expect(shape(insertBlock([b('a', 60, 66)], b('n', 62, 66), ids()))).toEqual([['n', 62, 66]]);
    expect(shape(insertBlock([b('a', 60, 66)], b('n', 63, 66), ids()))).toEqual([['a', 60, 63], ['n', 63, 66]]);
  });
  it('맞닿은 블록은 그대로', () => {
    expect(shape(insertBlock([b('a', 60, 66)], b('n', 66, 72), ids()))).toEqual([['a', 60, 66], ['n', 66, 72]]);
  });
  it('칸으로 블록 찾기', () => {
    const list = [b('a', 60, 66), b('c', 66, 72)];
    expect(blockAt(list, 65)?.id).toBe('a');
    expect(blockAt(list, 66)?.id).toBe('c');
    expect(blockAt(list, 72)).toBeUndefined();
  });
});
