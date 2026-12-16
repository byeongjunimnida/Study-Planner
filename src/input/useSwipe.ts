import { useEffect, useRef, type RefObject } from 'react';
import { onPenStart } from './palm';

const MIN_DISTANCE_PX = 60;
const MAX_TIME_MS = 900;
/** 손가락을 다른 용도로 쓰는 곳: 할 일 색 점 끌기, 00~06시 창, 가로로 넘기는 칩 목록 */
const IGNORE = '[data-part="dot"], .extended-layer, .chips';

/** 손가락 하나로 옆으로 밀면 알린다. 1은 왼쪽으로 밀기(다음), -1은 오른쪽으로 밀기(이전). */
export function useSwipe(ref: RefObject<HTMLElement | null>, onSwipe: (direction: 1 | -1) => void) {
  const handler = useRef(onSwipe);
  handler.current = onSwipe;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fingers = new Set<number>();
    let start: { id: number; x: number; y: number; time: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      fingers.add(e.pointerId);
      const usable = fingers.size === 1 && !(e.target as Element).closest(IGNORE);
      start = usable ? { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp } : null;
    };
    const up = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      if (start?.id !== e.pointerId) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const ok = e.timeStamp - start.time < MAX_TIME_MS && Math.abs(dx) > MIN_DISTANCE_PX && Math.abs(dx) > Math.abs(dy) * 1.6;
      start = null;
      if (ok) handler.current(dx < 0 ? 1 : -1);
    };
    const cancel = (e: PointerEvent) => {
      fingers.delete(e.pointerId);
      if (start?.id === e.pointerId) start = null;
    };
    el.addEventListener('pointerdown', down, { capture: true });
    window.addEventListener('pointerup', up, { capture: true });
    window.addEventListener('pointercancel', cancel, { capture: true });
    const offPen = onPenStart(() => { start = null; });
    return () => {
      el.removeEventListener('pointerdown', down, { capture: true });
      window.removeEventListener('pointerup', up, { capture: true });
      window.removeEventListener('pointercancel', cancel, { capture: true });
      offPen();
    };
  }, [ref]);
}
