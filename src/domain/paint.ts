import type { Cell, CellMap, CellRange } from './types';

function paint(cells: CellMap, range: CellRange, value: Cell): CellMap {
  const next: CellMap = { ...cells };
  for (let i = range.start; i < range.end; i++) next[i] = value;
  return next;
}

/** 형광펜. 이미 있던 색이나 빨간 펜은 지워지고 새 색이 들어간다. 블록 전체 칠하기에도 쓴다. */
export function paintHighlight(cells: CellMap, range: CellRange, categoryId: string): CellMap {
  return paint(cells, range, { t: 'hl', cat: categoryId });
}

/** 빨간 펜(딴짓). 이미 있던 형광펜은 지워진다. */
export function paintRed(cells: CellMap, range: CellRange, distractionId: string): CellMap {
  return paint(cells, range, { t: 'red', item: distractionId });
}

/** 고른 종류의 펜만 지운다. */
export function eraseCells(cells: CellMap, targets: Iterable<number>, kind: Cell['t']): CellMap {
  const next: CellMap = { ...cells };
  for (const i of targets) if (next[i]?.t === kind) delete next[i];
  return next;
}

export interface CellRun extends CellRange {
  cell: Cell;
}

export function sameCell(a: Cell | undefined, b: Cell | undefined): boolean {
  if (!a || !b) return a === b;
  if (a.t === 'hl') return b.t === 'hl' && a.cat === b.cat;
  return b.t === 'red' && a.item === b.item;
}

/** 같은 내용이 이어진 칸들을 하나로 묶는다(그리기용). */
export function cellRuns(cells: CellMap, limit: CellRange): CellRun[] {
  const runs: CellRun[] = [];
  for (let i = limit.start; i < limit.end; i++) {
    const cell = cells[i];
    if (!cell) continue;
    const last = runs[runs.length - 1];
    if (last && last.end === i && sameCell(last.cell, cell)) last.end = i + 1;
    else runs.push({ start: i, end: i + 1, cell });
  }
  return runs;
}
