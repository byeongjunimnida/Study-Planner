import { CELLS_PER_HOUR } from './cells';
import type { CellRange } from './types';

/** 괄호와 그 안의 내용을 제거한다. 예: '독해(23p)' → '독해'. 짝이 안 맞는 괄호는 그대로 둔다. */
export function cleanLabel(raw: string): string {
  let text = raw;
  for (;;) {
    const next = text.replace(/[(（][^()（）]*[)）]/g, ' ');
    if (next === text) break;
    text = next;
  }
  return text.replace(/\s+/g, ' ').trim();
}

/** 범위를 시간 줄(1시간) 단위 조각으로 나눈다. */
export function splitIntoRows({ start, end }: CellRange): CellRange[] {
  const parts: CellRange[] = [];
  for (let s = start; s < end; ) {
    const rowEnd = (Math.floor(s / CELLS_PER_HOUR) + 1) * CELLS_PER_HOUR;
    const e = Math.min(end, rowEnd);
    parts.push({ start: s, end: e });
    s = e;
  }
  return parts;
}

/** 라벨을 보여줄 조각: 앞에서부터 라벨이 들어가는 첫 줄. 들어가는 줄이 없으면 null */
export function labelSegment(parts: CellRange[], fits: (part: CellRange) => boolean): CellRange | null {
  return parts.find(fits) ?? null;
}
