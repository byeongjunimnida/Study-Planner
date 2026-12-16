import { useEffect, type RefObject } from 'react';

/** 스크롤 영역 안에서 S펜으로 끌 때 목록이 같이 스크롤되지 않게 한다(손가락 스크롤은 그대로). */
export function usePenScrollGuard(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let pen = false;
    const down = (e: PointerEvent) => { pen = e.pointerType === 'pen'; };
    const touch = (e: TouchEvent) => { if (pen && e.cancelable) e.preventDefault(); };
    el.addEventListener('pointerdown', down, { capture: true });
    el.addEventListener('touchstart', touch, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down, { capture: true });
      el.removeEventListener('touchstart', touch);
    };
  }, [ref]);
}
