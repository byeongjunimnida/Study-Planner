import { describe, expect, it } from 'vitest';
import { categoryUsage, removeCategory, type CategoryData } from './category';
import { paintHighlight, paintRed } from './paint';

const r = (start: number, end: number) => ({ start, end });
const block = (id: string, categoryId: string) => ({ id, categoryId, start: 60, end: 66, label: '' });
const data = (): CategoryData => ({
  categories: [
    { id: 'sleep', kind: 'sleep', name: '수면', color: '', order: 0 },
    { id: 'eng', kind: 'study', name: '영어', color: '', order: 1 },
    { id: 'algo', kind: 'study', name: '알고리즘', color: '', order: 2 },
  ],
  planBlocks: [
    { ...block('p1', 'eng'), date: '2026-12-15', taskId: 't1' },
    { ...block('p2', 'algo'), date: '2026-12-16', taskId: null },
  ],
  templateBlocks: [block('m1', 'eng'), block('m2', 'sleep')],
  dayCells: [
    { date: '2026-12-15', cells: paintRed(paintHighlight({}, r(60, 66), 'eng'), r(66, 68), 'game') },
    { date: '2026-12-16', cells: paintHighlight(paintHighlight({}, r(60, 63), 'algo'), r(63, 66), 'eng') },
    { date: '2026-12-17', cells: paintHighlight({}, r(0, 36), 'sleep') },
  ],
  tasks: [
    { id: 't1', date: '2026-12-15', order: 0, text: '독해', categoryId: 'eng', estMinutes: 30, status: 'done', carried: false },
    { id: 't2', date: '2026-12-15', order: 1, text: 'DP', categoryId: 'algo', estMinutes: 30, status: 'none', carried: false },
  ],
});

describe('카테고리 삭제', () => {
  it('모든 날짜의 기록 시간을 더한다', () => {
    expect(categoryUsage(data().dayCells, 'eng')).toBe(90);
    expect(categoryUsage(data().dayCells, 'none')).toBe(0);
  });
  it('그 과목의 블록·형광펜·템플릿만 지운다', () => {
    const before = data();
    const out = removeCategory(before, 'eng');
    expect(out.categories.map((c) => c.id)).toEqual(['sleep', 'algo']);
    expect(out.planBlocks.map((b) => b.id)).toEqual(['p2']);
    expect(out.templateBlocks.map((b) => b.id)).toEqual(['m2']);
    expect(Object.keys(out.dayCells[0]!.cells)).toEqual(['66', '67']);
    expect(Object.keys(out.dayCells[1]!.cells)).toEqual(['60', '61', '62']);
    expect(out.dayCells[2]).toBe(before.dayCells[2]);
    expect(categoryUsage(out.dayCells, 'eng')).toBe(0);
  });
  it('할 일은 내용을 남기고 색만 뺀다', () => {
    const out = removeCategory(data(), 'eng');
    expect(out.tasks.map((t) => [t.text, t.categoryId])).toEqual([['독해', null], ['DP', 'algo']]);
  });
  it('수면 같은 기본 카테고리는 지우지 않는다', () => {
    const before = data();
    expect(removeCategory(before, 'sleep')).toBe(before);
  });
});
