import { describe, expect, it } from 'vitest';
import { cellRuns, eraseCells, paintHighlight, paintRed, runAt } from './paint';

const r = (start: number, end: number) => ({ start, end });

describe('형광펜과 빨간 펜', () => {
  it('칠하는 순서와 상관없이 한 칸에 겹칠 수 있다', () => {
    const a = paintRed(paintHighlight({}, r(60, 66), 'eng'), r(63, 68), 'game');
    expect(a[62]).toEqual({ cat: 'eng' });
    expect(a[63]).toEqual({ cat: 'eng', red: 'game' });
    expect(a[67]).toEqual({ red: 'game' });
    expect(paintHighlight(paintRed({}, r(63, 68), 'game'), r(60, 66), 'eng')).toEqual(a);
  });
  it('형광펜끼리는 새 색으로 바뀐다', () => {
    const a = paintHighlight(paintHighlight({}, r(60, 63), 'eng'), r(60, 63), 'algo');
    expect(a).toEqual(paintHighlight({}, r(60, 63), 'algo'));
  });
  it('범위 밖과 원본은 바꾸지 않는다', () => {
    const a = paintHighlight({}, r(60, 63), 'eng');
    const copy = structuredClone(a);
    const out = paintRed(a, r(62, 64), 'web');
    expect(a).toEqual(copy);
    expect(Object.keys(out)).toEqual(['60', '61', '62', '63']);
  });
});

it('지우개는 고른 층만 지우고, 빈 칸은 없앤다', () => {
  const cells = paintRed(paintHighlight({}, r(60, 63), 'eng'), r(62, 64), 'game');
  expect(eraseCells(cells, [61, 62, 63], 'cat')).toEqual({ 60: { cat: 'eng' }, 62: { red: 'game' }, 63: { red: 'game' } });
  expect(eraseCells(cells, [61, 62, 63], 'red')).toEqual({ 60: { cat: 'eng' }, 61: { cat: 'eng' }, 62: { cat: 'eng' } });
});

it('층마다 이어진 칸을 묶는다', () => {
  const cells = paintRed(paintHighlight(paintHighlight({}, r(60, 63), 'a'), r(63, 65), 'b'), r(62, 66), 'game');
  expect(cellRuns(cells, r(36, 144), 'cat')).toEqual([
    { start: 60, end: 63, value: 'a' },
    { start: 63, end: 65, value: 'b' },
  ]);
  expect(cellRuns(cells, r(36, 144), 'red')).toEqual([{ start: 62, end: 66, value: 'game' }]);
  expect(cellRuns(cells, r(0, 36), 'cat')).toEqual([]);
});

it('탭한 칸이 들어 있는 구간을 찾는다', () => {
  const cells = paintRed(paintRed(paintHighlight({}, r(55, 70), 'eng'), r(58, 63), 'game'), r(63, 66), 'web');
  expect(runAt(cells, 60, 'red')).toEqual({ start: 58, end: 63, value: 'game' });
  expect(runAt(cells, 63, 'red')).toEqual({ start: 63, end: 66, value: 'web' });
  expect(runAt(cells, 56, 'red')).toBeNull();
  expect(runAt(paintRed({}, r(0, 144), 'game'), 143, 'red')).toEqual({ start: 0, end: 144, value: 'game' });
});
