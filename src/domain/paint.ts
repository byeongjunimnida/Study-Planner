import type { Cell, CellLayer, CellMap, CellRange } from './types';

const indexes = ({ start, end }: CellRange) => Array.from({ length: end - start }, (_, i) => start + i);

/** 값이 없는 항목을 남기지 않는다. */
function clean(cell: Cell): Cell {
  return Object.fromEntries(Object.entries(cell).filter(([, v]) => v !== undefined));
}

function paint(cells: CellMap, range: CellRange, layer: CellLayer, value: string, mark?: string, item?: string): CellMap {
  const key = `${layer}Mark` as const;
  const same = cells[range.start];
  if (same?.[layer] === value && (layer === 'red' || same.item === item) && chunkAt(cells, range.start, layer).join() === indexes(range).join()) return cells;
  const next: CellMap = { ...cells };
  for (const i of indexes(range)) next[i] = clean({ ...next[i], [layer]: value, [key]: mark, ...(layer === 'cat' && { item }) });
  return next;
}

/** 계획 블록에 물감 붓기. 아직 칠하지 않은 칸만 채워서 그 시간에 남긴 공부 같은 기록은 지우지 않는다. */
export function pourPaint(cells: CellMap, range: CellRange, categoryId: string, mark?: string, item?: string): CellMap {
  const empty = indexes(range).filter((i) => !cells[i]?.cat);
  if (!empty.length) return cells;
  const next: CellMap = { ...cells };
  for (const i of empty) next[i] = clean({ ...next[i], cat: categoryId, catMark: mark, item });
  return next;
}

/** 형광펜과 붓(item은 여가 항목). 이미 있던 색은 새 색으로 바뀌고, 빨간 펜은 그대로 둔다. mark는 한 번에 그은 덩어리의 이름 */
export function paintHighlight(cells: CellMap, range: CellRange, categoryId: string, mark?: string, item?: string): CellMap {
  return paint(cells, range, 'cat', categoryId, mark, item);
}

/** 빨간 펜(딴짓). 형광펜 위에 겹쳐진다. */
export function paintRed(cells: CellMap, range: CellRange, distractionId: string, mark?: string, _item?: string): CellMap {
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
    if (layer === 'cat') delete rest.item;
    if (rest.cat || rest.red) next[i] = rest;
    else delete next[i];
  }
  return next;
}

export function sameCell(a: Cell | undefined, b: Cell | undefined): boolean {
  return a?.cat === b?.cat && a?.red === b?.red && a?.catMark === b?.catMark && a?.redMark === b?.redMark
    && a?.item === b?.item;
}

export interface CellRun extends CellRange {
  value: string;
  /** 여가 항목 */
  item?: string;
}

const sameContent = (a: Cell | undefined, b: Cell | undefined, layer: CellLayer) =>
  a?.[layer] === b?.[layer] && (layer === 'red' || a?.item === b?.item);

/** 한 층에서 같은 내용이 이어진 칸들을 하나로 묶는다(그리기용). */
export function cellRuns(cells: CellMap, limit: CellRange, layer: CellLayer): CellRun[] {
  const runs: CellRun[] = [];
  for (let i = limit.start; i < limit.end; i++) {
    const value = cells[i]?.[layer];
    if (!value) continue;
    const last = runs[runs.length - 1];
    if (last && last.end === i && sameContent(cells[i - 1], cells[i], layer)) last.end = i + 1;
    else runs.push({ start: i, end: i + 1, value, ...(layer === 'cat' && cells[i]!.item && { item: cells[i]!.item }) });
  }
  return runs;
}

/** 그 칸이 들어 있는, 같은 내용으로 이어진 구간. 칠하지 않은 칸이면 null */
export function runAt(cells: CellMap, cell: number, layer: CellLayer): CellRun | null {
  const here = cells[cell];
  const value = here?.[layer];
  if (!value) return null;
  let start = cell;
  let end = cell + 1;
  while (sameContent(cells[start - 1], here, layer)) start--;
  while (sameContent(cells[end], here, layer)) end++;
  return { start, end, value, ...(layer === 'cat' && here.item && { item: here.item }) };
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
