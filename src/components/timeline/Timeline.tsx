import {
  useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent,
} from 'react';
import type { Change } from '../../db/changes';
import { newId } from '../../db/id';
import { repo, type PlanTarget } from '../../db/repo';
import { DEFAULT_DISTRACTION } from '../../db/seed';
import { db } from '../../db/schema';
import { cellAt, layoutRange, pointToTime, rowOrigin, snapRange, type GridLayout, type GridPoint } from '../../domain/cells';
import { splitIntoRows } from '../../domain/label';
import { cellRuns, chunkAt, eraseCells, runAt } from '../../domain/paint';
import { blockAt, rangeForTask, resizeRange, type BlockEdge } from '../../domain/plan';
import type { Category, CategoryKind, CellLayer, CellMap, CellRange, Task, TemplateBlock } from '../../domain/types';
import { onPenStart } from '../../input/palm';
import { useCategories, useCategoryMap, useDistractions } from '../../state/data';
import { record } from '../../state/history';
import { LocksContext } from '../../state/locks';
import { registerDropTarget, useTaskDrag } from '../../state/taskDrag';
import { useTools } from '../../state/tools';
import { CategoryChips } from '../common/CategoryChips';
import { Dialog } from '../common/Dialog';
import { InkEraserContext } from '../paper/inkEraser';
import { BlockPopover } from './BlockPopover';
import { DistractionPopover } from './DistractionPopover';
import { choicesOf, hasChoices, PlanChoicePopover } from './PlanChoicePopover';
import { applyToBlocks, applyToCells, isSaved, type Pending, type PendingChange } from './pending';
import { MarkInfoPopover } from './MarkInfoPopover';
import { layoutSize } from './layouts';
import { Bracket, BrushRun, GridLines, HighlightRun, Labels, RedRun } from './layers';

const TAP_SLOP_PX = 7;
const LONG_PRESS_MS = 500;
/** 저장이 끝난 뒤에도 화면 데이터로 확인되지 않을 때 임시 표시를 남겨 두는 최대 시간 */
const SETTLE_MS = 1000;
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

/** 붓으로 칠하는 카테고리: 수면과 여가 */
type BrushCategory = Category & { kind: 'sleep' | 'leisure' };
const isBrushed = (c: Category | undefined): c is BrushCategory => c?.kind === 'sleep' || c?.kind === 'leisure';

type Preview =
  | { kind: 'plan' | 'hl'; range: CellRange; color: string; /** 조절 중이라 원래 자리는 숨길 블록 */ blockId?: string }
  | { kind: 'brush'; range: CellRange; category: BrushCategory }
  | { kind: 'red'; range: CellRange };

/** 한 번 문지르는 동안의 지우개. 처음 닿은 곳의 맨 위 종류만 지운다. */
interface Erasing {
  kind: 'ink' | CellLayer | 'plan' | null;
  /** 'cat'일 때 처음 닿은 것의 종류. 공부·수면·여가는 따로 지워진다. */
  painted?: CategoryKind;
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

const samePreview = (a: Preview | null, b: Preview | null) =>
  a === b || (!!a && !!b && a.kind === b.kind && a.range.start === b.range.start && a.range.end === b.range.end);

export function Timeline({ layout, target, blocks, cells, droppable }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const tools = useTools();
  const categories = useCategories();
  const categoryMap = useCategoryMap();
  const distractions = useDistractions();
  const inkEraser = useContext(InkEraserContext);
  const locks = useContext(LocksContext);
  const size = layoutSize(layout);
  const limit = useMemo(() => layoutRange(layout), [layout]);
  const date = 'date' in target ? target.date : null;

  const gesture = useRef<Gesture | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [erasing, setErasing] = useState<Erasing | null>(null);
  const [openBlock, setOpenBlock] = useState<{ id: string; x: number; y: number } | null>(null);
  const [openMark, setOpenMark] = useState<{ cell: number; layer: CellLayer; x: number; y: number } | null>(null);
  const [redChoice, setRedChoice] = useState<{ range: CellRange; x: number; y: number } | null>(null);
  /** 무엇인지 고르는 중인 계획이나 여가 */
  const [planChoice, setPlanChoice] = useState<{ range: CellRange; category: Category; leisure: boolean; x: number; y: number } | null>(null);
  const [needCategory, setNeedCategory] = useState<{ task: Task; cell: number } | null>(null);

  /** 그 칸에서 붓을 대면 칠해질 카테고리. 수면·여가 계획 위라면 그 계획, 아니면 고른 물감 */
  const brushAt = (cell: number): BrushCategory | undefined => {
    const planned = categoryMap.get(blockAt(blocks, cell)?.categoryId ?? '');
    return isBrushed(planned) ? planned : categories.filter(isBrushed).find((c) => c.kind === tools.brush);
  };
  const paintedAt = (cell: number) => categoryMap.get(currentCells[cell]?.cat ?? '');
  const paintLocked = (cell: number) => locks[isBrushed(paintedAt(cell)) ? 'brush' : 'highlight'];
  const equipped = tools.categoryId ? categoryMap.get(tools.categoryId) : undefined;

  const toPaper = useCallback((clientX: number, clientY: number) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * size.width, y: ((clientY - r.top) / r.height) * size.height };
  }, [size.width, size.height]);

  // ── 저장하는 동안에도 그은 것은 계속 보인다 ──
  const [pending, setPending] = useState<Pending[]>([]);
  const nextKey = useRef(0);
  const save = useCallback((change: PendingChange, saved: Promise<Change[]>) => {
    const key = ++nextKey.current;
    setPending((list) => [...list, { ...change, key }]);
    const drop = () => setPending((list) => list.filter((p) => p.key !== key));
    record(saved).then(() => {
      setPending((list) => list.map((p) => (p.key === key ? { ...p, done: true } : p)));
      window.setTimeout(drop, SETTLE_MS);
    }, (error: unknown) => {
      drop();
      throw error;
    });
  }, []);
  useLayoutEffect(() => {
    setPending((list) => {
      const left = list.filter((p) => !(p.done && isSaved(p, cells, blocks)));
      return left.length === list.length ? list : left;
    });
  }, [pending, cells, blocks]);
  const currentCells = useMemo(() => applyToCells(cells, pending), [cells, pending]);
  const currentBlocks = useMemo(() => applyToBlocks(blocks, pending), [blocks, pending]);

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
    if (!date) return;
    const range = rangeForTask(cell);
    const block = { id: newId(), ...range, categoryId, label: task.text };
    save({ kind: 'block', block }, repo.addBlock({ date }, range, categoryId, task.text, task.id));
  }, [date, save]);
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
      into.kind ??= currentCells[cell]?.red && !locks.red ? 'red'
        : currentCells[cell]?.cat && !paintLocked(cell) ? 'cat'
        : block && !locks.plan ? 'plan' : null;
      if (into.kind === 'cat' && !into.cells.size) into.painted = paintedAt(cell)?.kind;
      if (into.kind === 'cat' && into.painted !== paintedAt(cell)?.kind) continue;
      if (into.kind === 'plan' && block) into.blocks.add(block.id);
      else if ((into.kind === 'red' || into.kind === 'cat') && !into.cells.has(cell)) {
        for (const c of chunkAt(currentCells, cell, into.kind)) into.cells.add(c);
      }
    }
    setErasing({ ...into, cells: new Set(into.cells), blocks: new Set(into.blocks) });
  };
  const commitErase = (e: Erasing) => {
    const { kind } = e;
    if (kind === 'ink') inkEraser?.current?.commit();
    else if (kind === 'plan') {
      const ids = [...e.blocks];
      save({ kind: 'eraseBlocks', ids }, repo.removeBlocks(target, ids));
    } else if (kind && date) {
      const targets = [...e.cells];
      save({ kind: 'erase', layer: kind, cells: targets }, repo.erase(date, targets, kind));
    }
    setErasing(null);
  };

  // ── 빨간 펜 ──
  const commitRed = (range: CellRange, item: string) => {
    if (date) save({ kind: 'paint', layer: 'red', range, value: item }, repo.markRed(date, range, item));
    setPreview(null);
  };

  // ── 계획 펜 ──
  /** 할 일을 골랐으면 할 일의 내용, 아니면 카테고리 이름이 라벨이 된다. */
  const drawPlan = async (range: CellRange, { id, name }: Category) => {
    const task = date && tools.taskId ? await db.tasks.get(tools.taskId) : undefined;
    return repo.addBlock(target, range, id, task?.text ?? name, task?.id ?? null);
  };
  const commitChoice = ({ range, category: { id, name }, leisure: painted }: NonNullable<typeof planChoice>, label: string) => {
    if (painted) highlight(range, id, label === name ? undefined : label);
    else save({ kind: 'block', block: { id: newId(), ...range, categoryId: id, label } }, repo.addBlock(target, range, id, label));
    setPreview(null);
  };

  // 항목을 고르지 않은 채 화면을 떠나도 그은 것은 남긴다.
  const pendingChoice = useRef<(() => void) | null>(null);
  pendingChoice.current = redChoice ? () => commitRed(redChoice.range, DEFAULT_DISTRACTION)
    : planChoice ? () => commitChoice(planChoice, planChoice.category.name)
    : null;
  useEffect(() => () => pendingChoice.current?.(), []);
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

  const highlight = (range: CellRange, categoryId: string, item?: string) => {
    if (date) save({ kind: 'paint', layer: 'cat', range, value: categoryId, item }, repo.highlight(date, range, categoryId, item));
  };

  const previewFor = (g: Gesture): Preview | null => {
    if (g.resize) {
      const { block, edge } = g.resize;
      const range = resizeRange(block, edge, Math.round(g.last.pos));
      return { kind: 'plan', range, color: categoryMap.get(block.categoryId)?.color ?? 'transparent', blockId: block.id };
    }
    const range = snapRange(g.from, g.last, limit);
    if (tools.tool === 'red') return { kind: 'red', range };
    if (tools.tool === 'brush') {
      const category = brushAt(cellAt(g.from));
      return category ? { kind: 'brush', range, category } : null;
    }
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
      g.erasing = { kind: null, cells: new Set(), blocks: new Set() };
      eraseAlong(g.erasing, e.clientX, e.clientY, e.clientX, e.clientY);
    }
    if (tools.tool === 'highlight' && date) {
      const block = blockAt(blocks, cellAt(from));
      // 형광펜은 공부 계획만 통째로 칠한다.
      if (block && categoryMap.get(block.categoryId)?.kind === 'study') {
        g.timer = window.setTimeout(() => {
          gesture.current = null;
          navigator.vibrate?.(15);
          highlight({ start: block.start, end: block.end }, block.categoryId);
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
      const next = previewFor(g);
      setPreview((now) => (samePreview(now, next) ? now : next));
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
      const at = { x: e.clientX, y: e.clientY };
      const planned = block && categoryMap.get(block.categoryId);
      if (date && g.draws && tools.tool === 'brush' && block && isBrushed(planned) && !currentCells[cell]?.cat) {
        // 수면이나 여가 계획을 누르면 그 계획만큼 한 번에 긋는다. 여가 항목은 계획의 라벨을 따른다.
        const range = { start: block.start, end: block.end };
        const item = planned.kind === 'leisure' ? choicesOf(planned).find((c) => c === block.label) : undefined;
        save({ kind: 'pour', range, value: planned.id, item }, repo.pour(date, range, planned.id, item));
      } else if (cells[cell]?.red) setOpenMark({ cell, layer: 'red', ...at });
      else if (isBrushed(paintedAt(cell))) setOpenMark({ cell, layer: 'cat', ...at });
      else if (block) setOpenBlock({ id: block.id, x: e.clientX, y: e.clientY });
      return;
    }
    finish(g, e.clientX, e.clientY);
  };

  /** 그은 것을 저장한다. */
  const finish = (g: Gesture, x: number, y: number) => {
    const p = g.draws ? previewFor(g) : null;
    if (p?.kind === 'red') {
      setPreview(p);
      setRedChoice({ range: p.range, x, y });
      return;
    }
    const hasTask = !!date && !!tools.taskId;
    if (p?.kind === 'plan' && !g.resize && hasChoices(equipped) && !hasTask) {
      setPreview(p);
      setPlanChoice({ range: p.range, category: equipped, leisure: false, x, y });
      return;
    }
    if (p?.kind === 'brush' && p.category.kind === 'leisure') {
      setPreview(p);
      setPlanChoice({ range: p.range, category: p.category, leisure: true, x, y });
      return;
    }
    setPreview(null);
    if (!p) return;
    if (g.resize) {
      const { block, edge } = g.resize;
      save(
        { kind: 'block', block: { ...block, ...p.range, id: newId() }, replaces: block.id },
        repo.resizeBlock(target, block.id, edge, Math.round(g.last.pos)),
      );
    } else if (p.kind === 'plan') {
      const label = hasTask ? '' : equipped!.name;
      const block = { id: newId(), ...p.range, categoryId: equipped!.id, label };
      save({ kind: 'block', block }, drawPlan(p.range, equipped!));
    } else highlight(p.range, p.kind === 'brush' ? p.category.id : equipped!.id);
  };

  // 손바닥이나 시스템 동작으로 입력이 끊겨도 이미 그은 것은 버리지 않는다.
  const onPointerCancel = (e: ReactPointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    cancelGesture();
    if (g.erasing) commitErase(g.erasing);
    else if (g.moved) finish(g, g.clientX, g.clientY);
  };

  const kind = erasing?.kind;
  const shownCells = useMemo(
    () => (erasing && (kind === 'red' || kind === 'cat') ? eraseCells(currentCells, erasing.cells, kind) : currentCells),
    [currentCells, erasing, kind],
  );
  const highlights = useMemo(() => cellRuns(shownCells, limit, 'cat'), [shownCells, limit]);
  const reds = useMemo(() => cellRuns(shownCells, limit, 'red'), [shownCells, limit]);
  const shown = preview ?? dragPreview;
  const resizing = preview?.kind === 'plan' ? preview.blockId : undefined;
  const shownBlocks = useMemo(
    () => currentBlocks.filter((b) => b.id !== resizing && !(kind === 'plan' && erasing!.blocks.has(b.id))),
    [currentBlocks, erasing, kind, resizing],
  );
  const markRun = openMark && runAt(cells, openMark.cell, openMark.layer);
  const painted = markRun && categoryMap.get(markRun.value);
  const markBlock = openMark && blockAt(blocks, openMark.cell);
  const focusedOn = (layer: CellLayer, r: CellRange) => openMark?.layer === layer && !!markRun && r.start < markRun.end && r.end > markRun.start;
  /** 탭한 쪽 열에서 그 구간이 차지하는 위아래 화면 좌표 */
  const markBounds = (run: CellRange, cell: number) => {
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
        className={`timeline ${markRun ? 'focusing' : ''}`}
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <GridLines layout={layout} />
        {highlights.map((r) => {
          const c = categoryMap.get(r.value);
          const color = c?.color ?? 'transparent';
          if (isBrushed(c)) return <BrushRun key={r.start} kind={c.kind} layout={layout} range={r} color={color} focused={focusedOn('cat', r)} />;
          return <HighlightRun key={r.start} layout={layout} range={r} color={color} />;
        })}
        {shown?.kind === 'brush' && <g className="preview"><BrushRun kind={shown.category.kind} layout={layout} range={shown.range} color={shown.category.color} /></g>}
        {shown?.kind === 'hl' && <g className="preview"><HighlightRun layout={layout} range={shown.range} color={shown.color} /></g>}
        {reds.map((r) => <RedRun key={r.start} layout={layout} range={r} focused={focusedOn('red', r)} />)}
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
      {markRun && openMark && (
        <MarkInfoPopover
          x={openMark.x}
          {...markBounds(markRun, openMark.cell)}
          run={markRun}
          name={openMark.layer === 'red' ? distractions.find((d) => d.id === markRun.value)?.name ?? '그냥' : markRun.item ?? painted?.name ?? ''}
          color={openMark.layer === 'red' ? 'var(--color-red)' : painted?.color ?? 'transparent'}
          onOpenBlock={markBlock ? () => { setOpenMark(null); setOpenBlock({ id: markBlock.id, x: openMark.x, y: openMark.y }); } : undefined}
          onClose={() => setOpenMark(null)}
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
      {planChoice && (
        <PlanChoicePopover
          x={planChoice.x}
          y={planChoice.y}
          title={planChoice.leisure ? '무엇을 했나요?' : '무엇을 할 건가요?'}
          category={planChoice.category}
          onChoose={(label) => {
            commitChoice(planChoice, label);
            setPlanChoice(null);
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
