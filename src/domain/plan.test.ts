import { describe, expect, it } from 'vitest';
import { blockAt, insertBlock, rangeForTask, resizeRange } from './plan';
import type { TemplateBlock } from './types';

const b = (id: string, start: number, end: number): TemplateBlock => ({ id, start, end, categoryId: 'c', label: id });
const ids = () => { let n = 0; return () => `new${++n}`; };
const shape = (list: TemplateBlock[]) => list.map((x) => [x.label, x.start, x.end]);

describe('계획 블록 길이', () => {
  it('할 일을 놓으면 30분, 자정에서 잘린다', () => {
    expect(rangeForTask(60)).toEqual({ start: 60, end: 63 });
    expect(rangeForTask(143)).toEqual({ start: 143, end: 144 });
  });
  it('가장자리를 옮겨도 한 칸은 남고 하루를 벗어나지 않는다', () => {
    const a = { start: 60, end: 66 };
    expect(resizeRange(a, 'end', 72)).toEqual({ start: 60, end: 72 });
    expect(resizeRange(a, 'end', 50)).toEqual({ start: 60, end: 61 });
    expect(resizeRange(a, 'start', 54)).toEqual({ start: 54, end: 66 });
    expect(resizeRange(a, 'start', 90)).toEqual({ start: 65, end: 66 });
    expect(resizeRange(a, 'end', 999)).toEqual({ start: 60, end: 144 });
    expect(resizeRange(a, 'start', -5)).toEqual({ start: 0, end: 66 });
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
  it('한 칸(10분)만 남아도 유지한다', () => {
    expect(shape(insertBlock([b('a', 60, 66)], b('n', 61, 66), ids()))).toEqual([['a', 60, 61], ['n', 61, 66]]);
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
