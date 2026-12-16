import { eraseCells, paintHighlight, paintRed, pourPaint } from '../../domain/paint';
import { insertBlock } from '../../domain/plan';
import type { CellLayer, CellMap, CellRange, TemplateBlock } from '../../domain/types';

/**
 * 화면에는 그었지만 저장된 내용이 아직 돌아오지 않은 일.
 * 연달아 그어도 앞의 것이 사라지지 않도록 여러 개를 쌓아 두고 저장된 내용 위에 겹쳐 보여준다.
 */
export type PendingChange =
  | { kind: 'paint'; layer: CellLayer; range: CellRange; value: string; item?: string }
  | { kind: 'pour'; range: CellRange; value: string; item?: string }
  | { kind: 'erase'; layer: CellLayer; cells: number[] }
  | { kind: 'block'; block: TemplateBlock; /** 길이를 바꾸는 중인 원래 블록 */ replaces?: string }
  | { kind: 'eraseBlocks'; ids: string[] };

export type Pending = PendingChange & { key: number; /** 저장이 끝났는지 */ done?: boolean };

export function applyToCells(cells: CellMap, list: Pending[]): CellMap {
  return list.reduce((c, p) => {
    const mark = `pending-${p.key}`;
    if (p.kind === 'pour') return pourPaint(c, p.range, p.value, mark, p.item);
    if (p.kind === 'paint') return p.layer === 'red' ? paintRed(c, p.range, p.value, mark) : paintHighlight(c, p.range, p.value, mark, p.item);
    return p.kind === 'erase' ? eraseCells(c, p.cells, p.layer) : c;
  }, cells);
}

export function applyToBlocks(blocks: TemplateBlock[], list: Pending[]): TemplateBlock[] {
  return list.reduce((b, p) => {
    let n = 0;
    if (p.kind === 'block') return insertBlock(b.filter((x) => x.id !== p.replaces), p.block, () => `${p.block.id}-${++n}`);
    return p.kind === 'eraseBlocks' ? b.filter((x) => !p.ids.includes(x.id)) : b;
  }, blocks);
}

/** 저장된 내용에 이미 들어 있으면 더 겹쳐 보일 필요가 없다. */
export function isSaved(p: Pending, cells: CellMap, blocks: TemplateBlock[]): boolean {
  switch (p.kind) {
    case 'paint':
      for (let i = p.range.start; i < p.range.end; i++) if (cells[i]?.[p.layer] !== p.value) return false;
      return true;
    case 'pour':
      for (let i = p.range.start; i < p.range.end; i++) if (!cells[i]?.cat) return false;
      return true;
    case 'erase':
      return p.cells.every((i) => !cells[i]?.[p.layer]);
    case 'block':
      return blocks.some((b) => b.start === p.block.start && b.end === p.block.end && b.categoryId === p.block.categoryId);
    case 'eraseBlocks':
      return !blocks.some((b) => p.ids.includes(b.id));
  }
}
