import { useLayoutEffect, useState, type RefObject } from 'react';
import { FIT, gripOf, moveView, settleView, type Grip, type ZoomView } from '../domain/zoom';
import { cancelTouches } from './palm';
import { paperMoved } from './paperMove';

const PAN_SLOP_PX = 10;
/** 종이 확대에 쓰지 않는 곳 */
const IGNORE = '.extended-layer, .edge-button';
/** 커진 종이에서 한 손가락이 다른 일을 하는 곳: 목록 스크롤, 색 점 끌기, 글 입력칸 */
const IGNORE_PAN = '.task-rows, .chips, input, textarea';

/**
 * 두 손가락으로 종이(layer)를 키우고, 커진 동안에는 한 손가락으로 옮긴다.
 * 움직이는 동안에는 React를 거치지 않고 위치만 바꾸며, 손을 떼면 배율을 돌려준다.
 * 잠그거나 장(view)이 바뀌면 원래 크기로 돌아간다.
 */
export function useZoom(area: RefObject<HTMLElement | null>, layer: RefObject<HTMLElement | null>, locked: boolean, view: string): number {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = area.current!;
    let now: ZoomView = FIT;
    const show = (next: ZoomView) => {
      now = next;
      layer.current!.style.transform = next.scale === 1 ? '' : `translate(${next.x}px, ${next.y}px) scale(${next.scale})`;
      paperMoved();
    };
    show(FIT);
    setScale(1);
    if (locked) return;

    const fingers = new Map<number, { x: number; y: number }>();
    let start: { view: ZoomView; grip: Grip } | null = null;
    let moving = false;
    const point = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const regrip = () => { start = fingers.size ? { view: now, grip: gripOf([...fingers.values()]) } : null; };
    const end = () => {
      if (!moving) return;
      moving = false;
      show(settleView(now));
      setScale(now.scale);
    };

    const down = (e: PointerEvent) => {
      const target = e.target as Element;
      // S펜이 닿으면 먼저 닿아 있던 손은 손바닥으로 본다.
      if (e.pointerType === 'pen') drop();
      if (e.pointerType !== 'touch' || fingers.size > 1 || target.closest(IGNORE)) return;
      if (!fingers.size && now.scale > 1 && target.closest(IGNORE_PAN)) return;
      fingers.set(e.pointerId, point(e));
      regrip();
      if (fingers.size < 2) return;
      // 첫 손가락이 하던 탭·길게 누르기를 멈추고, 둘째 손가락은 안쪽에 전하지 않는다.
      cancelTouches();
      moving = true;
      e.stopPropagation();
    };
    const move = (e: PointerEvent) => {
      if (!start || !fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, point(e));
      const grip = gripOf([...fingers.values()]);
      if (!moving) {
        if (now.scale === 1 || Math.hypot(grip.x - start.grip.x, grip.y - start.grip.y) < PAN_SLOP_PX) return;
        cancelTouches();
        moving = true;
      }
      show(moveView(start.view, start.grip, grip, { width: el.clientWidth, height: el.clientHeight }));
    };
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return;
      regrip();
      if (!fingers.size) end();
    };
    const drop = () => {
      fingers.clear();
      start = null;
      end();
    };

    const opts = { capture: true } as const;
    el.addEventListener('pointerdown', down, opts);
    window.addEventListener('pointermove', move, opts);
    window.addEventListener('pointerup', up, opts);
    window.addEventListener('pointercancel', up, opts);
    window.addEventListener('resize', reset);
    function reset() {
      fingers.clear();
      start = null;
      moving = false;
      show(FIT);
      setScale(1);
    }
    return () => {
      el.removeEventListener('pointerdown', down, opts);
      window.removeEventListener('pointermove', move, opts);
      window.removeEventListener('pointerup', up, opts);
      window.removeEventListener('pointercancel', up, opts);
      window.removeEventListener('resize', reset);
    };
  }, [area, layer, locked, view]);

  return scale;
}
