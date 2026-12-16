import { expect, it } from 'vitest';
import { applyToBlocks, applyToCells, isSaved, type Pending } from './pending';

const r = (start: number, end: number) => ({ start, end });
const paint = (key: number, start: number, end: number): Pending => ({ key, kind: 'paint', layer: 'cat', range: r(start, end), value: 'eng' });
const block = (id: string, start: number, end: number) => ({ id, start, end, categoryId: 'eng', label: '' });

it('연달아 그은 것이 저장 전에도 모두 보인다', () => {
  const cells = applyToCells({}, [paint(1, 42, 45), paint(2, 48, 50), { key: 3, kind: 'erase', layer: 'cat', cells: [42] }]);
  expect(Object.keys(cells).map(Number)).toEqual([43, 44, 48, 49]);
});

it('저장된 내용이 들어온 것만 치운다', () => {
  const saved = { 42: { cat: 'eng' }, 43: { cat: 'eng' }, 44: { cat: 'eng' } };
  expect([paint(1, 42, 45), paint(2, 48, 50)].map((p) => isSaved(p, saved, []))).toEqual([true, false]);
});

it('블록 그리기·길이 조절·지우기', () => {
  const now = [block('a', 42, 48), block('b', 50, 54)];
  const draw: Pending = { key: 1, kind: 'block', block: block('p1', 46, 52) };
  expect(applyToBlocks(now, [draw]).map((b) => [b.start, b.end])).toEqual([[42, 46], [46, 52], [52, 54]]);
  const resize: Pending = { key: 2, kind: 'block', block: block('p2', 42, 45), replaces: 'a' };
  expect(applyToBlocks(now, [resize]).map((b) => [b.start, b.end])).toEqual([[42, 45], [50, 54]]);
  expect(isSaved(resize, {}, now)).toBe(false);
  const erase: Pending = { key: 3, kind: 'eraseBlocks', ids: ['b'] };
  expect(applyToBlocks(now, [erase])).toHaveLength(1);
  expect([isSaved(erase, {}, now), isSaved(erase, {}, [now[0]!])]).toEqual([false, true]);
});
