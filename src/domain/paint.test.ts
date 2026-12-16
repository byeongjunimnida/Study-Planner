import { describe, expect, it } from 'vitest';
import { cellRuns, eraseCells, paintHighlight, paintRed } from './paint';

const r = (start: number, end: number) => ({ start, end });

describe('형광펜과 빨간 펜', () => {
  it('나중에 칠한 쪽이 겹친 칸만 대체한다', () => {
    const a = paintRed(paintHighlight({}, r(60, 66), 'eng'), r(63, 66), 'game');
    expect(a[62]).toEqual({ t: 'hl', cat: 'eng' });
    expect(a[63]).toEqual({ t: 'red', item: 'game' });
    const c = paintHighlight(a, r(64, 65), 'algo');
    expect(c[63]).toEqual({ t: 'red', item: 'game' });
    expect(c[64]).toEqual({ t: 'hl', cat: 'algo' });
  });
  it('다른 색을 칠하면 원래 색은 없어진다', () => {
    const a = paintHighlight(paintHighlight({}, r(60, 63), 'eng'), r(60, 63), 'algo');
    expect(a).toEqual(paintHighlight({}, r(60, 63), 'algo'));
  });
  it('같은 색을 다시 칠해도 결과가 같다', () => {
    const a = paintHighlight({}, r(60, 63), 'eng');
    expect(paintHighlight(a, r(60, 63), 'eng')).toEqual(a);
  });
  it('범위 밖은 건드리지 않고 원본도 바꾸지 않는다', () => {
    const a = paintHighlight({}, r(60, 63), 'eng');
    const copy = structuredClone(a);
    const out = paintRed(a, r(62, 64), 'web');
    expect(a).toEqual(copy);
    expect(Object.keys(out)).toEqual(['60', '61', '62', '63']);
  });
});

describe('지우개', () => {
  const cells = paintRed(paintHighlight({}, r(60, 66), 'eng'), r(63, 66), 'game');
  it('형광펜 지우개는 빨간 칸을 안 지운다', () => {
    expect(Object.keys(eraseCells(cells, [62, 63], 'hl'))).toEqual(['60', '61', '63', '64', '65']);
  });
  it('빨간 펜 지우개는 형광펜 칸을 안 지운다', () => {
    expect(Object.keys(eraseCells(cells, [62, 63], 'red'))).toEqual(['60', '61', '62', '64', '65']);
  });
});

it('이어진 같은 칸을 묶는다', () => {
  const cells = paintHighlight(paintHighlight({}, r(60, 63), 'a'), r(63, 65), 'b');
  expect(cellRuns(cells, r(36, 144))).toEqual([
    { start: 60, end: 63, cell: { t: 'hl', cat: 'a' } },
    { start: 63, end: 65, cell: { t: 'hl', cat: 'b' } },
  ]);
  expect(cellRuns(cells, r(0, 36))).toEqual([]);
});
