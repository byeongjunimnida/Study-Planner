import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { repo, type PlanTarget } from '../../db/repo';
import { DEFAULT_DISTRACTION } from '../../db/seed';
import {
  cellAt, layoutRange, pointToTime, snapRange, type GridLayout, type GridPoint,
} from '../../domain/cells';
import { cellRuns, eraseCells } from '../../domain/paint';
import { blockAt, normalizePlanRange, rangeForTask } from '../../domain/plan';
import type { CellMap, CellRange, Task, TemplateBlock } from '../../domain/types';
import { onPenStart } from '../../input/palm';
import { useCategories, useCategoryMap } from '../../state/data';
import { record } from '../../state/history';
import { registerDropTarget, useTaskDrag } from '../../state/taskDrag';
import { useTools } from '../../state/tools';
import { CategoryChips } from '../common/CategoryChips';
import { Dialog } from '../common/Dialog';
import { BlockPopover } from './BlockPopover';
import { DistractionPopover } from './DistractionPopover';
import { layoutSize } from './layouts';
import { Bracket, GridLines, HighlightRun, Labels, RedRun } from './layers';

const TAP_SLOP_PX = 7;
const LONG_PRESS_MS = 500;
/** 저장 결과가 돌아올 때까지 미리보기를 남겨 두는 최대 시간 */
const SETTLE_MS = 400;

interface Props {
  layout: GridLayout;
  target: PlanTarget;
  blocks: TemplateBlock[];
  cells: CellMap;
  /** 할 일을 끌어다 놓을 수 있는 시간표인지 */
  droppable?: boolean;
}

type Preview = { kind: 'plan' | 'hl'; range: CellRange; color: string } | { kind: 'red'; range: CellRange };

/** 지우는 중인 것들. 화면에서 먼저 숨기고, 손을 뗄 때 한 번에 저장한다. */
interface Erasing {
  cells: Set<number>;
  blocks: Set<string>;
}

interface Gesture {
  erasing: Erasing | null;
  id: number;
  from: GridPoint;
  last: GridPoint;
  clientX: number;
  clientY: number;
  x: number;
  y: number;
  moved: boolean;
  draws: boolean;
  timer: number;
}

export function Timeline({ layout, target, blocks, cells, droppable }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const tools = useTools();
  const categories = useCategories();
  const categoryMap = useCategoryMap();
  const size = layoutSize(layout);
  const limit = useMemo(() => layoutRange(layout), [layout]);
  const date = target === 'template' ? null : target.date;

  const gesture = useRef<Gesture | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [erasing, setErasing] = useState<Erasing | null>(null);
  const settling = useRef(0);
  const [openBlock, setOpenBlock] = useState<{ id: string; x: number; y: number } | null>(null);
  const [redChoice, setRedChoice] = useState<{ range: CellRange; x: number; y: number } | null>(null);
  const [needCategory, setNeedCategory] = useState<{ task: Task; cell: number } | null>(null);

  const equipped = tools.categoryId ? categoryMap.get(tools.categoryId) : undefined;

  const toPaper = useCallback((clientX: number, clientY: number) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * size.width, y: ((clientY - r.top) / r.height) * size.height };
  }, [size.width, size.height]);

  // 저장된 내용이 화면에 들어오면 미리보기를 치운다.
  useLayoutEffect(() => {
    if (!settling.current) return;
    clearTimeout(settling.current);
    settling.current = 0;
    setPreview(null);
    setErasing(null);
  }, [cells, blocks]);
  const settle = () => {
    clearTimeout(settling.current);
    settling.current = window.setTimeout(() => {
      settling.current = 0;
      setPreview(null);
      setErasing(null);
    }, SETTLE_MS);
  };

  const cancelGesture = useCallback(() => {
    if (gesture.current) clearTimeout(gesture.current.timer);
    gesture.current = null;
  }, []);
  useEffect(() => cancelGesture, [cancelGesture]);

  // 손바닥이 먼저 닿은 뒤 S펜을 대면 손바닥 쪽 동작은 버린다.
  const touching = useRef(false);
  useEffect(() => onPenStart(() => { if (touching.current) cancelGesture(); }), [cancelGesture]);

  // ── 할 일 끌어다 놓기 ──
  const drag = useTaskDrag();
  const dropCell = useCallback((clientX: number, clientY: number): number | null => {
    const { x, y } = toPaper(clientX, clientY);
    if (x < 0 || y < 0 || x > size.width || y > size.height) return null;
    return cellAt(pointToTime(layout, x, y));
  }, [toPaper, layout, size.width, size.height]);
  const placeTask = useCallback((task: Task, cell: number, categoryId: string) => {
    void record(repo.addBlock(target, rangeForTask(cell, task.estMinutes), categoryId, task.text, task.id));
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
    return { kind: 'plan', range: rangeForTask(cell, drag.task.estMinutes), color: c ?? 'var(--color-text-muted)' };
  }, [droppable, drag, dropCell, categoryMap]);

  // ── 지우개: 지나간 칸(블록)만 지운다 ──
  const eraseAlong = (into: Erasing, x0: number, y0: number, x1: number, y1: number) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8));
    const gridW = layout.cellW * 6;
    for (let i = 0; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps;
      const y = y0 + ((y1 - y0) * i) / steps;
      const inside = y >= 0 && y < size.height && layout.columns.some((c) => x >= c.x && x < c.x + gridW);
      if (!inside) continue;
      const cell = cellAt(pointToTime(layout, x, y));
      if (tools.eraser === 'plan') {
        const block = blockAt(blocks, cell);
        if (block) into.blocks.add(block.id);
      } else if (cells[cell]?.t === tools.eraser) into.cells.add(cell);
    }
    setErasing({ cells: new Set(into.cells), blocks: new Set(into.blocks) });
  };
  const commitErase = ({ cells: erased, blocks: ids }: Erasing) => {
    if (ids.size) void record(repo.removeBlocks(target, [...ids]));
    if (erased.size && date && (tools.eraser === 'hl' || tools.eraser === 'red')) {
      void record(repo.erase(date, [...erased], tools.eraser));
    }
    settle();
  };

  const commitRed = (range: CellRange, item: string) => {
    if (date) void record(repo.markRed(date, range, item));
    settle();
  };
  // 항목을 고르지 않은 채 화면을 떠나도 기록은 남긴다.
  const pendingRed = useRef<(() => void) | null>(null);
  pendingRed.current = redChoice ? () => commitRed(redChoice.range, DEFAULT_DISTRACTION) : null;
  useEffect(() => () => pendingRed.current?.(), []);

  const previewFor = (range: CellRange): Preview | null => {
    if (tools.tool === 'red') return { kind: 'red', range };
    if (!equipped) return null;
    if (tools.tool === 'plan') return { kind: 'plan', range: normalizePlanRange(range), color: equipped.color };
    if (tools.tool === 'highlight') return { kind: 'hl', range, color: equipped.color };
    return null;
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (gesture.current || e.button !== 0) return;
    const { x, y } = toPaper(e.clientX, e.clientY);
    const from = pointToTime(layout, x, y);
    e.currentTarget.setPointerCapture(e.pointerId);
    touching.current = e.pointerType === 'touch';
    const g: Gesture = {
      id: e.pointerId, from, last: from, clientX: e.clientX, clientY: e.clientY, x, y,
      moved: false, draws: e.pointerType !== 'touch', timer: 0, erasing: null,
    };
    gesture.current = g;

    if (g.draws && tools.tool === 'eraser') {
      clearTimeout(settling.current);
      settling.current = 0;
      g.erasing = { cells: new Set(), blocks: new Set() };
      eraseAlong(g.erasing, x, y, x, y);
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
      if (Math.hypot(e.clientX - g.clientX, e.clientY - g.clientY) < TAP_SLOP_PX) return;
      g.moved = true;
      clearTimeout(g.timer);
    }
    if (!g.draws) return;
    const { x, y } = toPaper(e.clientX, e.clientY);
    if (g.erasing) eraseAlong(g.erasing, g.x, g.y, x, y);
    else if (tools.tool === 'eraser') return;
    else {
      g.last = pointToTime(layout, x, y, g.last);
      if (settling.current) {
        clearTimeout(settling.current);
        settling.current = 0;
      }
      setPreview(previewFor(snapRange(g.from, g.last, limit)));
    }
    g.x = x;
    g.y = y;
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
      const block = blockAt(blocks, cellAt(g.from));
      if (block) setOpenBlock({ id: block.id, x: e.clientX, y: e.clientY });
      return;
    }
    if (!g.draws) return;
    const p = previewFor(snapRange(g.from, g.last, limit));
    if (!p) return;
    setPreview(p);
    if (p.kind === 'red') {
      setRedChoice({ range: p.range, x: e.clientX, y: e.clientY });
      return;
    }
    if (p.kind === 'plan') void record(repo.addBlock(target, p.range, equipped!.id));
    else if (date) void record(repo.highlight(date, p.range, equipped!.id));
    settle();
  };

  const onPointerCancel = () => {
    const g = gesture.current;
    cancelGesture();
    if (g?.erasing) commitErase(g.erasing);
    setPreview(null);
  };

  const runs = useMemo(() => {
    const kind = erasing?.cells.size ? cells[[...erasing.cells][0]!]?.t : undefined;
    return cellRuns(kind ? eraseCells(cells, erasing!.cells, kind) : cells, limit);
  }, [cells, limit, erasing]);
  const shownBlocks = useMemo(
    () => (erasing?.blocks.size ? blocks.filter((b) => !erasing.blocks.has(b.id)) : blocks),
    [blocks, erasing],
  );
  const shown = preview ?? dragPreview;
  const opened = openBlock && blocks.find((b) => b.id === openBlock.id);

  return (
    <>
      <svg
        ref={svg}
        className="timeline"
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <GridLines layout={layout} />
        {runs.map(({ start, end, cell }) =>
          cell.t === 'hl' ? (
            <HighlightRun key={start} layout={layout} range={{ start, end }} color={categoryMap.get(cell.cat)?.color ?? 'transparent'} />
          ) : (
            <RedRun key={start} layout={layout} range={{ start, end }} />
          ),
        )}
        {shownBlocks.map((b) => (
          <Bracket key={b.id} layout={layout} range={b} limit={limit} color={categoryMap.get(b.categoryId)?.color ?? 'transparent'} />
        ))}
        {shown && (
          <g className="preview">
            {shown.kind === 'plan' && <Bracket layout={layout} range={shown.range} limit={limit} color={shown.color} filled />}
            {shown.kind === 'hl' && <HighlightRun layout={layout} range={shown.range} color={shown.color} />}
            {shown.kind === 'red' && <RedRun layout={layout} range={shown.range} />}
          </g>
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
        <Dialog title="과목을 먼저 골라주세요" onClose={() => setNeedCategory(null)}>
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
