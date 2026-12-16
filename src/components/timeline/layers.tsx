import { memo, useId, useMemo } from 'react';
import { CELLS_PER_HOUR, rowOrigin, type GridLayout } from '../../domain/cells';
import { cleanLabel, labelSegment, splitIntoRows } from '../../domain/label';
import type { CellRange, TemplateBlock } from '../../domain/types';
import { font, paperFont } from '../../styles/tokens';
import { HOUR_W } from './layouts';
import { roughBand } from './texture';

/** 형광펜은 칸 높이(70)보다 얇고, 위쪽에 라벨 자리를 남긴다. */
const MARK_TOP = 23;
const MARK_H = 41;
const LABEL_INDENT = 9;
const LABEL_MARGIN = 4;
const LABEL_SIZES = [paperFont.label, paperFont.sm];

interface Box { x: number; y: number; w: number; row: number; start: number }

/** 범위를 줄마다 하나의 상자로 바꾼다. */
function boxes(layout: GridLayout, range: CellRange): Box[] {
  return splitIntoRows(range).flatMap((part) => {
    const hour = Math.floor(part.start / CELLS_PER_HOUR);
    const o = rowOrigin(layout, hour);
    if (!o) return [];
    return [{
      x: o.x + (part.start - hour * CELLS_PER_HOUR) * layout.cellW,
      y: o.y,
      w: (part.end - part.start) * layout.cellW,
      row: hour,
      start: part.start,
    }];
  });
}

const clip = (r: CellRange, limit: CellRange): CellRange => ({
  start: Math.max(r.start, limit.start),
  end: Math.min(r.end, limit.end),
});

/** 같은 자리·같은 색이면 다시 그리지 않는다. */
function sameMark<P extends { range: CellRange }>(a: P, b: P): boolean {
  return (Object.keys({ ...a, ...b }) as (keyof P)[]).every((k) =>
    k === 'range' ? a.range.start === b.range.start && a.range.end === b.range.end : a[k] === b[k],
  );
}

export const GridLines = memo(function GridLines({ layout }: { layout: GridLayout }) {
  const { columns, rowsPerColumn, top, cellW, rowH } = layout;
  const gridW = cellW * CELLS_PER_HOUR;
  const rows = Array.from({ length: rowsPerColumn }, (_, i) => i);
  return (
    <>
      {columns.map((c) => (
        <g key={c.startHour}>
          {Array.from({ length: CELLS_PER_HOUR - 1 }, (_, i) => c.x + (i + 1) * cellW).map((x) => (
            <line key={x} className="line-faint" x1={x} x2={x} y1={top} y2={top + rowsPerColumn * rowH} />
          ))}
          {rows.map((i) => (
            <g key={i}>
              <line className="line" x1={c.x - HOUR_W} x2={c.x + gridW} y1={top + i * rowH} y2={top + i * rowH} />
              <text className="hour" x={c.x - HOUR_W / 2} y={top + i * rowH + rowH / 2 + 7}>
                {String(c.startHour + i).padStart(2, '0')}
              </text>
            </g>
          ))}
          <rect className="frame" x={c.x - HOUR_W} y={top} width={gridW + HOUR_W} height={rowsPerColumn * rowH} />
          <line className="line" x1={c.x} x2={c.x} y1={top} y2={top + rowsPerColumn * rowH} />
        </g>
      ))}
    </>
  );
});

interface MarkProps { layout: GridLayout; range: CellRange; color: string }

export const HighlightRun = memo(function HighlightRun({ layout, range, color }: MarkProps) {
  // 얼룩은 같은 색을 조금 진하게 해서 그린다.
  const stain = { fill: `color-mix(in srgb, ${color} 82%, black)` };
  return (
    <g fill={color} className="highlight">
      {boxes(layout, range).map((b) => (
        <g key={b.start}>
          <path d={roughBand(b.x, b.x + b.w, MARK_TOP + b.y, MARK_H, b.row, 1.3)} opacity={0.88} />
          {/* 잉크가 고르지 않게 묻은 얼룩 */}
          <path d={roughBand(b.x, b.x + b.w, MARK_TOP + b.y + 5, 8, b.row + 100, 2.4)} style={stain} opacity={0.13} />
          <path d={roughBand(b.x, b.x + b.w, MARK_TOP + b.y + 27, 9, b.row + 200, 2.6)} style={stain} opacity={0.18} />
        </g>
      ))}
    </g>
  );
}, sameMark);

/** 붓으로 남긴 수면·여가. 칸 배경에 그 색을 아주 옅게 깔아 공부 기록보다 튀지 않는다. */
export const BrushRun = memo(function BrushRun({ layout, range, color, kind, focused }: MarkProps & { kind: 'sleep' | 'leisure'; focused?: boolean }) {
  return (
    <g className={`highlight brushed ${kind} ${focused ? 'focused' : ''}`} fill={color}>
      {boxes(layout, range).map((b) => <rect key={b.start} x={b.x} y={b.y} width={b.w} height={layout.rowH} />)}
    </g>
  );
}, sameMark);

/** 칸을 가득 채우는 옅은 빗금. 아래의 형광펜과 글씨가 비쳐 보인다. */
export const RedRun = memo(function RedRun({ layout, range, focused }: Omit<MarkProps, 'color'> & { focused?: boolean }) {
  const id = useId();
  return (
    <g className={`red-mark ${focused ? 'focused' : ''}`}>
      <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect className="red-stripe" width="3" height="12" />
      </pattern>
      {boxes(layout, range).map((b) => (
        <g key={b.start}>
          <rect className="red-base" x={b.x} y={b.y} width={b.w} height={layout.rowH} />
          <rect x={b.x} y={b.y} width={b.w} height={layout.rowH} fill={`url(#${id})`} />
          {focused && <rect className="red-outline" x={b.x + 2} y={b.y + 2} width={b.w - 4} height={layout.rowH - 4} rx={4} />}
        </g>
      ))}
    </g>
  );
}, sameMark);

interface BracketProps extends MarkProps {
  limit: CellRange;
  filled?: boolean;
  /** 계획 펜일 때 끌 수 있는 손잡이를 보여준다. */
  handles?: boolean;
}

/** 시작 칸 왼쪽 위 「 와 끝 칸 오른쪽 아래 」 만 그린다. */
export const Bracket = memo(function Bracket({ layout, range, color, limit, filled, handles }: BracketProps) {
  const visible = clip(range, limit);
  if (visible.end <= visible.start) return null;
  const all = boxes(layout, visible);
  const first = all[0]!;
  const last = all[all.length - 1]!;
  const arm = 17;
  const m = 3;
  const right = last.x + last.w - m;
  const bottom = last.y + layout.rowH - m;
  return (
    <g className="bracket" style={{ stroke: `color-mix(in srgb, ${color} 78%, black)` }}>
      {filled && all.map((b) => (
        <rect key={b.start} className="plan-fill" x={b.x} y={b.y} width={b.w} height={layout.rowH} style={{ fill: color }} />
      ))}
      {range.start >= limit.start && (
        <path d={`M${first.x + m} ${first.y + m + arm}V${first.y + m}H${first.x + m + arm}`} />
      )}
      {range.end <= limit.end && <path d={`M${right} ${bottom - arm}V${bottom}H${right - arm}`} />}
      {handles && range.start >= limit.start && <rect className="handle" x={first.x - 4} y={first.y + layout.rowH / 2 - 12} width={8} height={24} rx={4} />}
      {handles && range.end <= limit.end && <rect className="handle" x={last.x + last.w - 4} y={last.y + layout.rowH / 2 - 12} width={8} height={24} rx={4} />}
    </g>
  );
}, sameMark);

let measureCtx: CanvasRenderingContext2D | null = null;
function textWidth(text: string, size: number): number {
  measureCtx ??= document.createElement('canvas').getContext('2d')!;
  measureCtx.font = `600 ${size}px ${font.body}`;
  return measureCtx.measureText(text).width;
}

/** 모든 라벨은 형광펜·빨간 펜 위에 그린다. 칸에 안 들어가면 작게, 그래도 안 되면 숨긴다. */
export function Labels({ layout, blocks, limit }: { layout: GridLayout; blocks: TemplateBlock[]; limit: CellRange }) {
  const items = useMemo(
    () =>
      blocks.flatMap((b) => {
        const text = cleanLabel(b.label);
        if (!text) return [];
        const sizeIn = (p: CellRange) =>
          LABEL_SIZES.find((s) => textWidth(text, s) <= (p.end - p.start) * layout.cellW - LABEL_INDENT - LABEL_MARGIN);
        const segment = labelSegment(splitIntoRows(clip(b, limit)), (p) => sizeIn(p) !== undefined);
        if (!segment) return [];
        const box = boxes(layout, segment)[0];
        if (!box) return [];
        const size = sizeIn(segment)!;
        return [{ id: b.id, text, size, x: box.x + LABEL_INDENT, y: box.y + 6 + size }];
      }),
    [layout, blocks, limit],
  );
  return (
    <g className="labels">
      {items.map((l) => <text key={l.id} x={l.x} y={l.y} fontSize={l.size}>{l.text}</text>)}
    </g>
  );
}
