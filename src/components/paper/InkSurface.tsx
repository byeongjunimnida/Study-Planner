import { useContext, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { repo } from '../../db/repo';
import { strokeHit } from '../../domain/ink';
import { inkWindow, needsRedraw } from '../../domain/inkWindow';
import type { PenWidth, Stroke } from '../../domain/types';
import { onPaperMove } from '../../input/paperMove';
import { useStrokes } from '../../state/data';
import { record } from '../../state/history';
import { LocksContext } from '../../state/locks';
import { getTools, useTools } from '../../state/tools';
import { color, penWidth } from '../../styles/tokens';
import { InkEraserContext, type InkEraser } from './inkEraser';

const ERASER_RADIUS = 12;
/** 저장 결과가 화면 데이터로 돌아올 때까지 임시 그림을 남겨 두는 시간 */
const SETTLE_MS = 150;

interface Draft {
  points: number[];
  width: PenWidth;
  color: string;
}

interface Props {
  surface: string;
  width: number;
  height: number;
  scale: number;
  children: ReactNode;
}

/**
 * 일반 펜 레이어. 일반 펜이나 지우개일 때 S펜 입력을 안쪽 요소보다 먼저 가로챈다.
 * 단, 버튼은 그대로 눌리고, 시간표 위의 지우개는 시간표가 맡는다(칠한 것과 함께 지우므로).
 * 손가락 입력은 그대로 안쪽으로 보낸다.
 */
export function InkSurface({ surface, width, height, scale, children }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useStrokes(surface);
  const { tool } = useTools();
  const inkMode = tool === 'pen' || tool === 'eraser';
  const eraser = useRef<InkEraser | null>(null);

  const locked = useRef(false);
  locked.current = !!useContext(LocksContext).pen;
  const strokesRef = useRef<Stroke[]>(strokes);
  const drafts = useRef<Draft[]>([]);
  const hidden = useRef(new Set<string>());
  const redraw = useRef(() => {});

  useLayoutEffect(() => {
    const el = canvas.current!;
    /** 지금 화면에 보이는 종이 부분과, 화면만큼 선명하려면 필요한 배율 */
    const look = () => {
      const r = root.current!.getBoundingClientRect();
      const k = r.width / width || scale;
      const x = Math.max(0, -r.left) / k;
      const y = Math.max(0, -r.top) / k;
      const visible = { x, y, width: Math.min(width, (window.innerWidth - r.left) / k) - x, height: Math.min(height, (window.innerHeight - r.top) / k) - y };
      return { visible, sharp: k * (window.devicePixelRatio || 1) };
    };
    const place = ({ visible, sharp }: ReturnType<typeof look>) => {
      const w = inkWindow({ width, height }, visible, sharp);
      el.width = Math.round(w.width * w.ratio);
      el.height = Math.round(w.height * w.ratio);
      Object.assign(el.style, { left: `${w.x}px`, top: `${w.y}px`, width: `${w.width}px`, height: `${w.height}px` });
      return w;
    };
    let shown = place(look());
    redraw.current = () => {
      // 쓴 것이 없으면 종이만 한 투명 그림판을 화면에 겹치지 않는다.
      const empty = !strokesRef.current.length && !drafts.current.length;
      el.style.display = empty ? 'none' : '';
      if (empty) return;
      const ctx = el.getContext('2d')!;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.setTransform(shown.ratio, 0, 0, shown.ratio, -shown.x * shown.ratio, -shown.y * shown.ratio);
      for (const s of strokesRef.current) if (!hidden.current.has(s.id)) drawStroke(ctx, s);
      for (const d of drafts.current) drawStroke(ctx, d);
    };
    redraw.current();
    return onPaperMove(() => {
      const now = look();
      if (!needsRedraw(shown, now.visible, now.sharp)) return;
      shown = place(now);
      redraw.current();
    });
  }, [width, height, scale]);

  useLayoutEffect(() => {
    strokesRef.current = strokes;
    redraw.current();
  }, [strokes]);

  useEffect(() => {
    const el = root.current!;
    let active: { id: number; draft: Draft | null; x: number; y: number } | null = null;
    let erased = new Set<string>();
    let penTouch = false;

    const takes = (e: Event) => {
      const { tool: current } = getTools();
      if (current !== 'pen' && current !== 'eraser') return false;
      const target = e.target as Element;
      return !target.closest('button') && !(current === 'eraser' && target.closest('.timeline'));
    };
    const at = (clientX: number, clientY: number) => {
      const r = el.getBoundingClientRect();
      return { x: ((clientX - r.left) / r.width) * width, y: ((clientY - r.top) / r.height) * height };
    };
    const toPaper = (e: PointerEvent) => at(e.clientX, e.clientY);
    const swallow = (e: Event) => {
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
    };
    const round = (n: number, d: number) => Math.round(n * d) / d;

    const eraseLine = (x0: number, y0: number, x1: number, y1: number) => {
      if (locked.current) return;
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / ERASER_RADIUS));
      for (let i = 0; i <= steps; i++) {
        const px = x0 + ((x1 - x0) * i) / steps;
        const py = y0 + ((y1 - y0) * i) / steps;
        for (const s of strokesRef.current) {
          if (!hidden.current.has(s.id) && strokeHit(s.points, px, py, ERASER_RADIUS)) {
            hidden.current.add(s.id);
            erased.add(s.id);
          }
        }
      }
    };
    const settle = (done: () => void) =>
      setTimeout(() => {
        done();
        redraw.current();
      }, SETTLE_MS);
    const commitErase = () => {
      if (!erased.size) return;
      const ids = erased;
      erased = new Set();
      void record(repo.removeStrokes([...ids])).finally(() =>
        settle(() => { for (const id of ids) hidden.current.delete(id); }),
      );
    };
    eraser.current = {
      extend(x0, y0, x1, y1) {
        const a = at(x0, y0);
        const b = at(x1, y1);
        eraseLine(a.x, a.y, b.x, b.y);
        redraw.current();
        return erased.size > 0;
      },
      commit: commitErase,
    };

    const extend = (e: PointerEvent) => {
      if (!active) return;
      const { x, y } = toPaper(e);
      if (active.draft) {
        active.draft.points.push(round(x, 10), round(y, 10), round(e.pressure || 0.5, 100));
      } else {
        eraseLine(active.x, active.y, x, y);
      }
      active.x = x;
      active.y = y;
    };

    const down = (e: PointerEvent) => {
      penTouch = false;
      if (e.pointerType === 'touch' || !takes(e)) return;
      swallow(e);
      penTouch = true;
      if (active || e.button !== 0) return;
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      el.setPointerCapture(e.pointerId);
      const tools = getTools();
      const draft = tools.tool === 'pen' ? { points: [], width: tools.width, color: color.ink } : null;
      if (draft) drafts.current.push(draft);
      active = { id: e.pointerId, draft, ...toPaper(e) };
      extend(e);
      redraw.current();
    };
    const move = (e: PointerEvent) => {
      if (active?.id !== e.pointerId) return;
      swallow(e);
      const events = e.getCoalescedEvents?.() ?? [];
      for (const c of events.length ? events : [e]) extend(c);
      redraw.current();
    };
    const up = (e: PointerEvent) => {
      if (active?.id !== e.pointerId) return;
      swallow(e);
      const { draft } = active;
      active = null;
      if (draft) {
        void record(repo.addStroke({ surface, ...draft })).finally(() =>
          settle(() => { drafts.current = drafts.current.filter((d) => d !== draft); }),
        );
      } else commitErase();
    };
    // 펜이 만든 터치·마우스·클릭 이벤트가 입력칸이나 할 일에 닿지 않게 한다.
    const touch = (e: TouchEvent) => { if (penTouch) swallow(e); };
    const mouse = (e: MouseEvent) => { if (penTouch) swallow(e); };
    const click = (e: MouseEvent) => { if ((e as PointerEvent).pointerType !== 'touch' && takes(e)) swallow(e); };

    const opts = { capture: true, passive: false } as const;
    el.addEventListener('pointerdown', down, opts);
    el.addEventListener('pointermove', move, opts);
    el.addEventListener('pointerup', up, opts);
    el.addEventListener('pointercancel', up, opts);
    el.addEventListener('touchstart', touch, opts);
    el.addEventListener('mousedown', mouse, opts);
    el.addEventListener('click', click, opts);
    return () => {
      el.removeEventListener('pointerdown', down, opts);
      el.removeEventListener('pointermove', move, opts);
      el.removeEventListener('pointerup', up, opts);
      el.removeEventListener('pointercancel', up, opts);
      el.removeEventListener('touchstart', touch, opts);
      el.removeEventListener('mousedown', mouse, opts);
      el.removeEventListener('click', click, opts);
    };
  }, [surface, width, height]);

  return (
    <div ref={root} className={`ink-surface ${inkMode ? 'ink-mode' : ''}`} style={{ width, height }}>
      <InkEraserContext value={eraser}>{children}</InkEraserContext>
      <canvas ref={canvas} className="ink-canvas" />
    </div>
  );
}

/** 필압에 따라 굵기가 조금씩 달라지는 획 */
function drawStroke(ctx: CanvasRenderingContext2D, { points: p, width, color: c }: Draft) {
  const base = penWidth[width];
  const w = (pressure: number) => base * (0.5 + pressure);
  ctx.strokeStyle = c;
  ctx.fillStyle = c;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const n = p.length / 3;
  if (n === 1) {
    ctx.beginPath();
    ctx.arc(p[0]!, p[1]!, w(p[2]!) / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  let px = p[0]!, py = p[1]!;
  for (let i = 1; i < n; i++) {
    const x = p[i * 3]!, y = p[i * 3 + 1]!;
    const last = i === n - 1;
    const mx = last ? x : (x + p[i * 3 + 3]!) / 2;
    const my = last ? y : (y + p[i * 3 + 4]!) / 2;
    ctx.lineWidth = w(p[i * 3 + 2]!);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(x, y, mx, my);
    ctx.stroke();
    px = mx;
    py = my;
  }
}
