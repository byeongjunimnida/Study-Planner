import { EXTENDED_END } from './cells';
import type { Cell, CellMap, TemplateBlock } from './types';

/** 첫 버전의 칸: 형광펜과 빨간 펜 중 하나만 들어갔다. */
export type CellV1 = { t: 'hl'; cat: string } | { t: 'red'; item: string };

export function migrateCells(cells: Record<number, CellV1 | Cell>): CellMap {
  const out: CellMap = {};
  for (const [k, c] of Object.entries(cells)) {
    out[Number(k)] = 't' in c ? (c.t === 'hl' ? { cat: c.cat } : { red: c.item }) : c;
  }
  return out;
}

/** 템플릿에서 00~06시가 빠졌으므로, 화면에 안 보이는 부분이 남지 않게 잘라낸다. */
export function dropExtendedTemplate(blocks: TemplateBlock[]): TemplateBlock[] {
  return blocks
    .filter((b) => b.end > EXTENDED_END)
    .map((b) => (b.start < EXTENDED_END ? { ...b, start: EXTENDED_END } : b));
}
