import { useEffect, useState } from 'react';

const GHOST_CLICK_MS = 300;

/** 창을 연 터치가 남긴 클릭이 새로 뜬 창을 바로 누르지 않도록, 잠깐 뒤부터 입력을 받는다. */
export function useArmed() {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setArmed(true), GHOST_CLICK_MS);
    return () => clearTimeout(t);
  }, []);
  return armed ? undefined : ({ pointerEvents: 'none' } as const);
}
