import {
  useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent,
} from 'react';
import { repo, type PlanTarget } from '../../db/repo';
import { DEFAULT_DISTRACTION } from '../../db/seed';
import { db } from '../../db/schema';
import { cellAt, layoutRange, pointToTime, rowOrigin, snapRange, type GridLayout, type GridPoint } from '../../domain/cells';
import { splitIntoRows } from '../../domain/label';
import { cellRuns, chunkAt, eraseCells, runAt } from '../../domain/paint';
import { blockAt, rangeForTask, resizeRange, type BlockEdge } from '../../domain/plan';
import type { CellLayer, CellMap, CellRange, Task, TemplateBlock } from '../../domain/types';
import { onPenStart } from '../../input/palm';
import { useCategories, useCategoryMap } from '../../state/data';
import { record } from '../../state/history';
import { LocksContext } from '../../state/locks';
import { registerDropTarget, useTaskDrag } from '../../state/taskDrag';
import { useTools } from '../../state/tools';
import { CategoryChips } from '../common/CategoryChips';
import { Dialog } from '../common/Dialog';
import { InkEraserContext } from '../paper/inkEraser';
import { BlockPopover } from './BlockPopover';
import { DistractionPopover } from './DistractionPopover';
import { RedInfoPopover } from './RedInfoPopover';
import { layoutSize } from './layouts';
import { Bracket, GridLines, HighlightRun, Labels, RedRun } from './layers';

const TAP_SLOP_PX = 7;
const LONG_PRESS_MS = 500;
/** 저장 결과가 돌아올 때까지 미리보기를 남겨 두는 최대 시간 */
const SETTLE_MS = 400;
/** 블록 가장자리를 잡을 수 있는 너비(종이 단위). 바로 옆에 새 블록을 그릴 수 있게 바깥쪽은 좁다. */
const EDGE_INSIDE = 22;
const EDGE_OUTSIDE = 8;

interface Props {
  layout: GridLayout;
  target: PlanTarget;
  blocks: TemplateBlock[];
  cells: CellMap;
  /** 할 일을 끌어다 놓을 수 있는 시간표인지 */
  droppable?: boolean;
}

type Preview =
  | { kind: 'plan' | 'hl'; range: CellRange; color: string; /** 조절 중이라 원래 자리는 숨길 블록 */ blockId?: string }
  | { kind: 'red'; range: CellRange };

/** 한 번 문지르는 동안의 지우개. 처음 닿은 곳의 맨 위 종류만 지운다. */
interface Erasing {
  kind: 'ink' | CellLayer | 'plan' | null;
  cells: Set<number>;
  blocks: Set<string>;
}

interface Gesture {
  id: number;
  from: GridPoint;
  last: GridPoint;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
  moved: boolean;
  draws: boolean;
  timer: number;
  erasing: Erasing | null;
  resize: { block: TemplateBlock; edge: BlockEdge } | null;
}

export function Timeline({ layout, target, blocks, cells, droppable }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const tools = useTools();
  const categories = useCategories();
  const categoryMap = useCategoryMap();
  const inkEraser = useContext(InkEraserContext);
  const locks = useContext(LocksContext);
  const size = layoutSize(layout);
  const limit = useMemo(() => layoutRange(layout), [layout]);
  const date = target === 'template' ? null : target.date;

  const gesture = useRef<Gesture | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [erasing, setErasing] = useState<Erasing | null>(null);
  const settling = useRef(0);
  const [openBlock, setOpenBlock] = useState<{ id: string; x: number; y: number } | null>(null);
  const [openRed, setOpenRed] = useState<{ cell: number; x: number; y: number } | null>(null);
  const [redChoice, setRedChoice] = useState<{ range: CellRange; x: number; y: number } | null>(null);
  const [needCategory, setNeedCategory] = useState<{ task: Task; cell: number } | null>(null);

  const equipped = tools.categoryId ? categoryMap.get(tools.categoryId) : undefined;

  const toPaper = useCallback((clientX: number, clientY: number) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * size.width, y: ((clientY - r.top) / r.height) * size.height };
  }, [size.width, size.height]);

  // ── 저장된 내용이 화면에 들어오면 미리보기를 치운다 ──
  const stopSettling = () => {
    clearTimeout(settling.current);
    settling.current = 0;
  };
  const clearPreview = () => {
    stopSettling();
    setPreview(null);
    setErasing(null);
  };
  useLayoutEffect(() => {
    if (settling.current) clearPreview();
  }, [cells, blocks]);
  const settle = () => {
    stopSettling();
    settling.current = window.setTimeout(clearPreview, SETTLE_MS);
  };

  const cancelGesture = useCallback(() => {
    if (gesture.current) clearTimeout(gesture.current.timer);
    gesture.current = null;
  }, []);
  useEffect(() => cancelGesture, [cancelGesture]);

  // 손바닥이 먼저 닿은 뒤 S펜을 대면 손바닥 쪽 동작은 버린다.
  useEffect(() => onPenStart(() => { if (gesture.current && !gesture.current.draws) cancelGesture(); }), [cancelGesture]);

  // ── 할 일 끌어다 놓기 ──
  const drag = useTaskDrag();
  const dropCell = useCallback((clientX: number, clientY: number): number | null => {
    const { x, y } = toPaper(clientX, clientY);
    if (x < 0 || y < 0 || x > size.width || y > size.height) return null;
    return cellAt(pointToTime(layout, x, y));
  }, [toPaper, layout, size.width, size.height]);
  const placeTask = useCallback((task: Task, cell: number, categoryId: string) => {
    if (date) void record(repo.addBlock({ date }, rangeForTask(cell), categoryId, task.text, task.id));
  }, [date]);
  useEffect(() => {
    if (!droppable) return;
    return registerDropTarget(({ task, x, y }) => {
      const cell = dropCell(x, y);
      if (cell === null) return false;
      if (task.categoryId) placeTask(task, cell, task.categoryId);
      else setNeedCategory({ task, cell });
      return true;
    });
  }, [droppable, dropCell, placeTask]);
  const dragPreview = useMemo<Preview | null>(() => {
    if (!droppable || !drag || !svg.current) return null;
    const cell = dropCell(drag.x, drag.y);
    if (cell === null) return null;
    const c = drag.task.categoryId ? categoryMap.get(drag.task.categoryId)?.color : undefined;
    return { kind: 'plan', range: rangeForTask(cell), color: c ?? 'var(--color-text-muted)' };
  }, [droppable, drag, dropCell, categoryMap]);

  // ── 지우개 ──
  const eraseAlong = (into: Erasing, fromX: number, fromY: number, toX: number, toY: number) => {
    const a = toPaper(fromX, fromY);
    const b = toPaper(toX, toY);
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8));
    const gridW = layout.cellW * 6;
    for (let i = 0; i <= steps; i++) {
      if (!into.kind || into.kind === 'ink') {
        const cx = fromX + ((toX - fromX) * i) / steps;
        const cy = fromY + ((toY - fromY) * i) / steps;
        if (inkEraser?.current?.extend(cx, cy, cx, cy)) into.kind = 'ink';
        if (into.kind === 'ink') continue;
      }
      const x = a.x + ((b.x - a.x) * i) / steps;
      const y = a.y + ((b.y - a.y) * i) / steps;
      const inside = y >= 0 && y < size.height && layout.columns.some((c) => x >= c.x && x < c.x + gridW);
      if (!inside) continue;
      const cell = cellAt(pointToTime(layout, x, y));
      const block = blockAt(blocks, cell);
      // 잠긴 종류는 없는 것처럼 지나치고 그 아래 것을 본다.
      into.kind ??= cells[cell]?.red && !locks.red ? 'red'
        : cells[cell]?.cat && !locks.highlight ? 'cat'
        : block && !locks.plan ? 'plan' : null;
      if (into.kind === 'plan' && block) into.blocks.add(block.id);
      else if ((into.kind === 'red' || into.kind === 'cat') && !into.cells.has(cell)) {
        for (const c of chunkAt(cells, cell, into.kind)) into.cells.add(c);
      }
    }
    setErasing({ kind: into.kind, cells: new Set(into.cells), blocks: new Set(into.blocks) });
  };
  const commitErase = (e: Erasing) => {
    const { kind } = e;
    if (kind === 'ink') inkEraser?.current?.commit();
    else if (kind === 'plan') void record(repo.removeBlocks(target, [...e.blocks]));
    else if (kind && date) void record(repo.erase(date, [...e.cells], kind));
    settle();
  };

  // ── 빨간 펜 ──
  const commitRed = (range: CellRange, item: string) => {
    if (date) void record(repo.markRed(date, range, item));
    settle();
  };
  // 항목을 고르지 않은 채 화면을 떠나도 기록은 남긴다.
  const pendingRed = useRef<(() => void) | null>(null);
  pendingRed.current = redChoice ? () => commitRed(redChoice.range, DEFAULT_DISTRACTION) : null;
  useEffect(() => () => pendingRed.current?.(), []);

  // ── 계획 펜 ──
  const drawPlan = async (range: CellRange, categoryId: string) => {
    const task = target !== 'template' && tools.taskId ? await db.tasks.get(tools.taskId) : undefined;
    return repo.addBlock(target, range, categoryId, task?.text ?? '', task?.id ?? null);
  };
  /** 점이 블록 가장자리에 있으면 어느 블록의 어느 쪽인지 */
  const edgeAt = (x: number, y: number): Gesture['resize'] => {
    const near = (cellHour: number, edgeCell: number) => {
      const o = rowOrigin(layout, cellHour);
      if (!o || y < o.y || y >= o.y + layout.rowH) return null;
      return x - (o.x + (edgeCell - cellHour * 6) * layout.cellW);
    };
    for (const block of blocks) {
      const s = near(Math.floor(block.start / 6), block.start);
      if (s !== null && s >= -EDGE_OUTSIDE && s <= EDGE_INSIDE) return { block, edge: 'start' };
      const e = near(Math.floor((block.end - 1) / 6), block.end);
      if (e !== null && e >= -EDGE_INSIDE && e <= EDGE_OUTSIDE) return { block, edge: 'end' };
    }
    return null;
  };

  const previewFor = (g: Gesture): Preview | null => {
    if (g.resize) {
      const { block, edge } = g.resize;
      const range = resizeRange(block, edge, Math.round(g.last.pos));
      return { kind: 'plan', range, color: categoryMap.get(block.categoryId)?.color ?? 'transparent', blockId: block.id };
    }
    const range = snapRange(g.from, g.last, limit);
    if (tools.tool === 'red') return { kind: 'red', range };
    if (!equipped) return null;
    if (tools.tool === 'plan') return { kind: 'plan', range, color: equipped.color };
    if (tools.tool === 'highlight') return { kind: 'hl', range, color: equipped.color };
    return null;
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (gesture.current || e.button !== 0) return;
    const { x, y } = toPaper(e.clientX, e.clientY);
    const from = pointToTime(layout, x, y);
    e.currentTarget.setPointerCapture(e.pointerId);
    const draws = e.pointerType !== 'touch';
    const g: Gesture = {
      id: e.pointerId, from, last: from, clientX: e.clientX, clientY: e.clientY, startX: e.clientX, startY: e.clientY,
      moved: false, draws, timer: 0, erasing: null, resize: draws && tools.tool === 'plan' ? edgeAt(x, y) : null,
    };
    gesture.current = g;

    if (draws && tools.tool === 'eraser') {
      stopSettling();
      g.erasing = { kind: null, cells: new Set(), blocks: new Set() };
      eraseAlong(g.erasing, e.clientX, e.clientY, e.clientX, e.clientY);
    }
    if (tools.tool === 'highlight' && date) {
      const block = blockAt(blocks, cellAt(from));
      if (block) {
        g.timer = window.setTimeout(() => {
          gesture.current = null;
          navigator.vibrate?.(15);
          void record(repo.highlight(date, { start: block.start, end: block.end }, block.categoryId));
        }, LONG_PRESS_MS);
      }
    }
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < TAP_SLOP_PX) return;
      g.moved = true;
      clearTimeout(g.timer);
    }
    if (!g.draws) return;
    if (g.erasing) eraseAlong(g.erasing, g.clientX, g.clientY, e.clientX, e.clientY);
    else {
      const { x, y } = toPaper(e.clientX, e.clientY);
      g.last = pointToTime(layout, x, y, g.last);
      stopSettling();
      setPreview(previewFor(g));
    }
    g.clientX = e.clientX;
    g.clientY = e.clientY;
  };

  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    cancelGesture();
    if (g.erasing) {
      commitErase(g.erasing);
      return;
    }
    if (!g.moved) {
      const cell = cellAt(g.from);
      const block = g.resize?.block ?? blockAt(blocks, cell);
      if (cells[cell]?.red) setOpenRed({ cell, x: e.clientX, y: e.clientY });
      else if (block) setOpenBlock({ id: block.id, x: e.clientX, y: e.clientY });
      return;
    }
    const p = g.draws ? previewFor(g) : null;
    if (!p) return;
    setPreview(p);
    if (p.kind === 'red') {
      setRedChoice({ range: p.range, x: e.clientX, y: e.clientY });
      return;
    }
    if (g.resize) void record(repo.resizeBlock(target, g.resize.block.id, g.resize.edge, Math.round(g.last.pos)));
    else if (p.kind === 'plan') void record(drawPlan(p.range, equipped!.id));
    else if (date) void record(repo.highlight(date, p.range, equipped!.id));
    settle();
  };

  const onPointerCancel = () => {
    const g = gesture.current;
    cancelGesture();
    if (g?.erasing) commitErase(g.erasing);
    else setPreview(null);
  };

  const kind = erasing?.kind;
  const shownCells = useMemo(
    () => (erasing && (kind === 'red' || kind === 'cat') ? eraseCells(cells, erasing.cells, kind) : cells),
    [cells, erasing, kind],
  );
  const highlights = useMemo(() => cellRuns(shownCells, limit, 'cat'), [shownCells, limit]);
  const reds = useMemo(() => cellRuns(shownCells, limit, 'red'), [shownCells, limit]);
  const shown = preview ?? dragPreview;
  const resizing = preview?.kind === 'plan' ? preview.blockId : undefined;
  const shownBlocks = useMemo(
    () => blocks.filter((b) => b.id !== resizing && !(kind === 'plan' && erasing!.blocks.has(b.id))),
    [blocks, erasing, kind, resizing],
  );
  const redRun = openRed && runAt(cells, openRed.cell, 'red');
  const redBlock = openRed && blockAt(blocks, openRed.cell);
  /** 탭한 쪽 열에서 그 구간이 차지하는 위아래 화면 좌표 */
  const redBounds = (run: CellRange, cell: number) => {
    const r = svg.current!.getBoundingClientRect();
    const scale = r.height / size.height;
    const tapped = rowOrigin(layout, Math.floor(cell / 6))!;
    const ys = splitIntoRows(run)
      .map((p) => rowOrigin(layout, Math.floor(p.start / 6)))
      .flatMap((o) => (o && o.x === tapped.x ? [o.y] : []));
    return { top: r.top + Math.min(...ys) * scale, bottom: r.top + (Math.max(...ys) + layout.rowH) * scale };
  };
  const opened = openBlock && blocks.find((b) => b.id === openBlock.id);

  return (
    <>
      <svg
        ref={svg}
        className={`timeline ${redRun ? 'focusing' : ''}`}
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <GridLines layout={layout} />
        {highlights.map((r) => (
          <HighlightRun key={r.start} layout={layout} range={r} color={categoryMap.get(r.value)?.color ?? 'transparent'} />
        ))}
        {shown?.kind === 'hl' && <g className="preview"><HighlightRun layout={layout} range={shown.range} color={shown.color} /></g>}
        {reds.map((r) => <RedRun key={r.start} layout={layout} range={r} focused={!!redRun && r.start < redRun.end && r.end > redRun.start} />)}
        {shown?.kind === 'red' && <g className="preview"><RedRun layout={layout} range={shown.range} /></g>}
        {shownBlocks.map((b) => (
          <Bracket
            key={b.id} layout={layout} range={b} limit={limit} handles={tools.tool === 'plan'}
            color={categoryMap.get(b.categoryId)?.color ?? 'transparent'}
          />
        ))}
        {shown?.kind === 'plan' && (
          <g className="preview"><Bracket layout={layout} range={shown.range} limit={limit} color={shown.color} filled /></g>
        )}
        <Labels layout={layout} blocks={shownBlocks} limit={limit} />
      </svg>

      {opened && openBlock && (
        <BlockPopover
          x={openBlock.x}
          y={openBlock.y}
          block={opened}
          category={categoryMap.get(opened.categoryId)}
          onSave={(label) => void record(repo.setBlockLabel(target, opened.id, label))}
          onClose={() => setOpenBlock(null)}
        />
      )}
      {redRun && openRed && (
        <RedInfoPopover
          x={openRed.x}
          {...redBounds(redRun, openRed.cell)}
          run={redRun}
          onOpenBlock={redBlock ? () => { setOpenRed(null); setOpenBlock({ id: redBlock.id, x: openRed.x, y: openRed.y }); } : undefined}
          onClose={() => setOpenRed(null)}
        />
      )}
      {redChoice && (
        <DistractionPopover
          x={redChoice.x}
          y={redChoice.y}
          onChoose={(item) => {
            commitRed(redChoice.range, item);
            setRedChoice(null);
          }}
        />
      )}
      {needCategory && (
        <Dialog title="카테고리를 먼저 골라주세요" onClose={() => setNeedCategory(null)}>
          <CategoryChips
            categories={categories}
            selected={null}
            onSelect={(id) => {
              void repo.updateTask(needCategory.task.id, { categoryId: id });
              placeTask(needCategory.task, needCategory.cell, id);
              setNeedCategory(null);
            }}
          />
        </Dialog>
      )}
    </>
  );
}
