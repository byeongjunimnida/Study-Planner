import { describe, expect, it } from 'vitest';
import { cellAt, cellToTime, layoutRange, pointToTime, rowOrigin, snapRange, type GridLayout, type GridPoint } from './cells';

const main: GridLayout = {
  columns: [{ startHour: 6, x: 50 }, { startHour: 15, x: 550 }],
  rowsPerColumn: 9, top: 0, cellW: 60, rowH: 70,
};
const ext: GridLayout = { columns: [{ startHour: 0, x: 50 }], rowsPerColumn: 6, top: 0, cellW: 60, rowH: 70 };
const range = layoutRange(main);

/** 시:분 → 위치 */
const at = (h: number, m: number): GridPoint => ({ hour: h, pos: h * 6 + m / 10 });

describe('칸과 시각', () => {
  it('칸 번호를 시각으로 바꾼다', () => {
    expect(cellToTime(0)).toBe('00:00');
    expect(cellToTime(36)).toBe('06:00');
    expect(cellToTime(143)).toBe('23:50');
    expect(cellToTime(144)).toBe('24:00');
  });
  it('시간표 범위', () => {
    expect(range).toEqual({ start: 36, end: 144 });
    expect(layoutRange(ext)).toEqual({ start: 0, end: 36 });
  });
  it('줄의 위치', () => {
    expect(rowOrigin(main, 6)).toEqual({ x: 50, y: 0 });
    expect(rowOrigin(main, 23)).toEqual({ x: 550, y: 560 });
    expect(rowOrigin(main, 3)).toBeNull();
  });
});

describe('10분 칸 스냅', () => {
  it('가장 가까운 칸 경계에 붙인다', () => {
    expect(snapRange(at(9, 4), at(10, 0), range)).toEqual({ start: 54, end: 60 });
    expect(snapRange(at(9, 6), at(10, 0), range)).toEqual({ start: 55, end: 60 });
  });
  it('거꾸로 드래그해도 결과가 같다', () => {
    expect(snapRange(at(11, 2), at(9, 4), range)).toEqual(snapRange(at(9, 4), at(11, 2), range));
  });
  it('아주 짧은 드래그는 시작한 칸 하나', () => {
    expect(snapRange(at(9, 2), at(9, 4), range)).toEqual({ start: 54, end: 55 });
    expect(snapRange(at(23, 58), at(23, 59), range)).toEqual({ start: 143, end: 144 });
  });
  it('시간표 범위를 벗어나지 않는다', () => {
    expect(snapRange({ hour: 0, pos: 0 }, { hour: 6, pos: 40 }, { start: 0, end: 36 })).toEqual({ start: 0, end: 36 });
  });
});

describe('좌표 → 시간', () => {
  it('점이 있는 칸을 찾는다', () => {
    expect(cellAt(pointToTime(main, 50 + 61, 5))).toBe(37);
    expect(cellAt(pointToTime(main, 550, 8 * 70 + 1))).toBe(138);
  });
  it('격자 밖은 가장 가까운 칸으로 붙는다', () => {
    expect(pointToTime(main, 0, -100).pos).toBe(36);
    const end = pointToTime(main, 9999, 9999);
    expect(end.pos).toBe(144);
    expect(cellAt(end)).toBe(143);
    expect(pointToTime(ext, 9999, 9999).pos).toBe(36);
  });
  it('줄 끝과 다음 줄 시작이 이어진다', () => {
    const from = pointToTime(main, 50 + 300, 35);
    const to = pointToTime(main, 50 + 120, 70 + 40, from);
    expect(snapRange(from, to, range)).toEqual({ start: 41, end: 44 });
  });
  it('14시 줄 다음은 오른쪽 15시 줄', () => {
    const from = pointToTime(main, 50 + 300, 8 * 70 + 35);
    const to = pointToTime(main, 550 + 60, 30, from);
    expect(to.hour).toBe(15);
    expect(snapRange(from, to, range)).toEqual({ start: 89, end: 91 });
  });
  it('손떨림으로는 줄이나 단이 바뀌지 않는다', () => {
    const from = pointToTime(main, 100, 60);
    expect(from.hour).toBe(6);
    expect(pointToTime(main, 200, 80, from).hour).toBe(6);
    expect(pointToTime(main, 200, 110, from).hour).toBe(7);
    expect(pointToTime(main, 560, 60, from)).toEqual({ hour: 6, pos: 42 });
  });
});
