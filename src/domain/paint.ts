import type { Cell, CellLayer, CellMap, CellRange } from './types';

function paint(cells: CellMap, range: CellRange, patch: Cell): CellMap {
  const next: CellMap = { ...cells };
  for (let i = range.start; i < range.end; i++) next[i] = { ...next[i], ...patch };
  return next;
}

/** 형광펜. 이미 있던 형광펜 색은 새 색으로 바뀌고, 빨간 펜은 그대로 둔다. */
export function paintHighlight(cells: CellMap, range: CellRange, categoryId: string): CellMap {
  return paint(cells, range, { cat: categoryId });
}

/** 빨간 펜(딴짓). 형광펜 위에 겹쳐진다. */
export function paintRed(cells: CellMap, range: CellRange, distractionId: string): CellMap {
  return paint(cells, range, { red: distractionId });
}

/** 고른 층만 지운다. 아무것도 안 남은 칸은 없앤다. */
export function eraseCells(cells: CellMap, targets: Iterable<number>, layer: CellLayer): CellMap {
  const next: CellMap = { ...cells };
  for (const i of targets) {
    if (!next[i]?.[layer]) continue;
    const rest: Cell = { ...next[i] };
    delete rest[layer];
    if (rest.cat || rest.red) next[i] = rest;
    else delete next[i];
  }
  return next;
}

export function sameCell(a: Cell | undefined, b: Cell | undefined): boolean {
  return a?.cat === b?.cat && a?.red === b?.red;
}

export interface CellRun extends CellRange {
  value: string;
}

/** 한 층에서 같은 내용이 이어진 칸들을 하나로 묶는다(그리기용). */
export function cellRuns(cells: CellMap, limit: CellRange, layer: CellLayer): CellRun[] {
  const runs: CellRun[] = [];
  for (let i = limit.start; i < limit.end; i++) {
    const value = cells[i]?.[layer];
    if (!value) continue;
    const last = runs[runs.length - 1];
    if (last && last.end === i && last.value === value) last.end = i + 1;
    else runs.push({ start: i, end: i + 1, value });
  }
  return runs;
}

/** 그 칸이 들어 있는, 같은 내용으로 이어진 구간. 칠하지 않은 칸이면 null */
export function runAt(cells: CellMap, cell: number, layer: CellLayer): CellRun | null {
  const value = cells[cell]?.[layer];
  if (!value) return null;
  let start = cell;
  let end = cell + 1;
  while (cells[start - 1]?.[layer] === value) start--;
  while (cells[end]?.[layer] === value) end++;
  return { start, end, value };
}
