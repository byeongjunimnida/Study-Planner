import type { CellRange } from './types';

export const CELL_MINUTES = 10;
export const CELLS_PER_HOUR = 6;
export const CELLS_PER_DAY = 144;
/** 확장 시간대 00:00~06:00의 끝 칸 */
export const EXTENDED_END = 36;

/** 칸 경계 번호 → 'HH:MM' (144 = '24:00') */
export function cellToTime(cell: number): string {
  const h = Math.floor(cell / CELLS_PER_HOUR);
  const m = (cell % CELLS_PER_HOUR) * CELL_MINUTES;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 시간표 모양. 여러 단(column)이 위에서 아래로, 왼쪽 단부터 이어진다. */
export interface GridLayout {
  /** 단마다 시작 시각과 첫 칸의 왼쪽 x 좌표 */
  columns: { startHour: number; x: number }[];
  rowsPerColumn: number;
  top: number;
  cellW: number;
  rowH: number;
}

export interface GridPoint {
  hour: number;
  /** 하루 시작부터 센 칸 위치(소수 포함). 14.5 = 14번 칸의 한가운데 */
  pos: number;
}

export function layoutRange(layout: GridLayout): CellRange {
  const first = layout.columns[0]!;
  const last = layout.columns[layout.columns.length - 1]!;
  return {
    start: first.startHour * CELLS_PER_HOUR,
    end: (last.startHour + layout.rowsPerColumn) * CELLS_PER_HOUR,
  };
}

export function rowOrigin(layout: GridLayout, hour: number): { x: number; y: number } | null {
  for (const c of layout.columns) {
    const row = hour - c.startHour;
    if (row >= 0 && row < layout.rowsPerColumn) return { x: c.x, y: layout.top + row * layout.rowH };
  }
  return null;
}

/** 손떨림으로 줄이 바뀌지 않도록 두는 여유(줄 높이·칸 너비 대비 비율) */
const ROW_SLACK = 0.3;
const COLUMN_SLACK = 0.5;

/**
 * 화면 좌표 → 시간 위치. 격자 밖은 가장 가까운 줄·칸으로 붙인다.
 * prev를 주면(드래그 중) 확실히 넘어갔을 때만 줄·단을 바꾼다.
 */
export function pointToTime(layout: GridLayout, x: number, y: number, prev?: GridPoint): GridPoint {
  const { columns, rowsPerColumn, top, cellW, rowH } = layout;
  const gridW = cellW * CELLS_PER_HOUR;

  let col: number;
  if (prev) {
    col = columns.findIndex((c) => prev.hour >= c.startHour && prev.hour < c.startHour + rowsPerColumn);
    const right = columns[col + 1];
    const left = columns[col - 1];
    if (right && x > right.x + cellW * COLUMN_SLACK) col += 1;
    else if (left && x < left.x + gridW - cellW * COLUMN_SLACK) col -= 1;
  } else {
    col = 0;
    for (let i = 1; i < columns.length; i++) {
      const boundary = (columns[i - 1]!.x + gridW + columns[i]!.x) / 2;
      if (x >= boundary) col = i;
    }
  }
  const column = columns[col]!;

  let row = Math.min(rowsPerColumn - 1, Math.max(0, Math.floor((y - top) / rowH)));
  if (prev) {
    const prevRow = prev.hour - column.startHour;
    if (prevRow >= 0 && prevRow < rowsPerColumn && row !== prevRow) {
      const rowTop = top + prevRow * rowH;
      const slack = rowH * ROW_SLACK;
      if (y > rowTop - slack && y < rowTop + rowH + slack) row = prevRow;
    }
  }

  const within = Math.min(CELLS_PER_HOUR, Math.max(0, (x - column.x) / cellW));
  const hour = column.startHour + row;
  return { hour, pos: hour * CELLS_PER_HOUR + within };
}

/** 점 아래에 있는 칸 번호 */
export function cellAt(p: GridPoint): number {
  return Math.min(Math.floor(p.pos), p.hour * CELLS_PER_HOUR + CELLS_PER_HOUR - 1);
}

/**
 * 드래그한 두 위치를 가장 가까운 칸 경계에 붙인다. 방향은 상관없다.
 * 붙인 결과가 비면 처음 닿은 칸 하나로 한다.
 */
export function snapRange(from: GridPoint, to: GridPoint, limit: CellRange): CellRange {
  const a = Math.round(Math.min(from.pos, to.pos));
  const b = Math.round(Math.max(from.pos, to.pos));
  if (a === b) {
    const c = cellAt(from);
    return { start: c, end: c + 1 };
  }
  return { start: Math.max(limit.start, a), end: Math.min(limit.end, b) };
}
