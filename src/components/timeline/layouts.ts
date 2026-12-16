import type { GridLayout } from '../../domain/cells';

/** 시각 글자가 들어가는 왼쪽 칸 너비 */
export const HOUR_W = 44;
export const CELL_W = 68;
export const ROW_H = 70;
const COLUMN_GAP = 40;
const GRID_W = CELL_W * 6;

/** 06:00~24:00, 두 줄 배치 */
export const MAIN_LAYOUT: GridLayout = {
  columns: [
    { startHour: 6, x: HOUR_W },
    { startHour: 15, x: HOUR_W + GRID_W + COLUMN_GAP + HOUR_W },
  ],
  rowsPerColumn: 9, top: 0, cellW: CELL_W, rowH: ROW_H,
};

/** 확장 시간대 00:00~06:00 */
export const EXTENDED_LAYOUT: GridLayout = {
  columns: [{ startHour: 0, x: HOUR_W }],
  rowsPerColumn: 6, top: 0, cellW: CELL_W, rowH: ROW_H,
};

export function layoutSize(l: GridLayout) {
  return { width: l.columns[l.columns.length - 1]!.x + l.cellW * 6, height: l.rowsPerColumn * l.rowH };
}
