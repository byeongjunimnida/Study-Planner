import { EXTENDED_END } from './cells';
import type { Cell, CellMap, Stroke, TemplateBlock } from './types';

/** 첫 버전의 칸: 형광펜과 빨간 펜 중 하나만 들어갔다. */
type CellV1 = { t: 'hl'; cat: string } | { t: 'red'; item: string };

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

/** 할 일이 7줄에서 6줄로 줄면서 시간표가 올라간 만큼(종이 좌표) */
const TIMELINE_RAISED = 58;
const OLD_TIMELINE_TOP = 594;

/** 하루 페이지의 시간표 위에 쓴 손글씨를 시간표와 함께 올린다. 위쪽에 쓴 것은 그대로 둔다. */
export function raiseTimelineInk(stroke: Stroke): Stroke {
  const ys = stroke.points.filter((_, i) => i % 3 === 1);
  const middle = ys.reduce((sum, y) => sum + y, 0) / ys.length;
  if (!stroke.surface.startsWith('day:') || !(middle >= OLD_TIMELINE_TOP)) return stroke;
  return { ...stroke, points: stroke.points.map((n, i) => (i % 3 === 1 ? n - TIMELINE_RAISED : n)) };
}
