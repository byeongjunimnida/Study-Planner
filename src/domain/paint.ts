import type { Cell, CellLayer, CellMap, CellRange } from './types';

const indexes = ({ start, end }: CellRange) => Array.from({ length: end - start }, (_, i) => start + i);

/** 값이 없는 항목을 남기지 않는다. */
function clean(cell: Cell): Cell {
  return Object.fromEntries(Object.entries(cell).filter(([, v]) => v !== undefined));
}

function paint(cells: CellMap, range: CellRange, layer: CellLayer, value: string, mark?: string): CellMap {
  const key = `${layer}Mark` as const;
  const same = cells[range.start];
  if (same?.[layer] === value && chunkAt(cells, range.start, layer).join() === indexes(range).join()) return cells;
  const next: CellMap = { ...cells };
  for (const i of indexes(range)) next[i] = clean({ ...next[i], [layer]: value, [key]: mark });
  return next;
}

/** 형광펜. 이미 있던 형광펜 색은 새 색으로 바뀌고, 빨간 펜은 그대로 둔다. mark는 한 번에 그은 덩어리의 이름 */
export function paintHighlight(cells: CellMap, range: CellRange, categoryId: string, mark?: string): CellMap {
  return paint(cells, range, 'cat', categoryId, mark);
}

/** 빨간 펜(딴짓). 형광펜 위에 겹쳐진다. */
export function paintRed(cells: CellMap, range: CellRange, distractionId: string, mark?: string): CellMap {
  return paint(cells, range, 'red', distractionId, mark);
}

/** 고른 층만 지운다. 아무것도 안 남은 칸은 없앤다. */
export function eraseCells(cells: CellMap, targets: Iterable<number>, layer: CellLayer): CellMap {
  const next: CellMap = { ...cells };
  for (const i of targets) {
    if (!next[i]?.[layer]) continue;
    const rest: Cell = { ...next[i] };
    delete rest[layer];
    delete rest[`${layer}Mark`];
    if (rest.cat || rest.red) next[i] = rest;
    else delete next[i];
  }
  return next;
}

export function sameCell(a: Cell | undefined, b: Cell | undefined): boolean {
  return a?.cat === b?.cat && a?.red === b?.red && a?.catMark === b?.catMark && a?.redMark === b?.redMark;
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

/**
 * 그 칸을 칠할 때 한 번에 그은 덩어리의 모든 칸.
 * 덩어리 이름이 없는 예전 기록은 같은 내용으로 이어진 구간을 한 덩어리로 본다.
 */
export function chunkAt(cells: CellMap, cell: number, layer: CellLayer): number[] {
  const key = `${layer}Mark` as const;
  const mark = cells[cell]?.[key];
  if (mark) return Object.keys(cells).map(Number).filter((i) => cells[i]![key] === mark);
  const run = runAt(cells, cell, layer);
  return run ? indexes(run).filter((i) => !cells[i]![key]) : [];
}
