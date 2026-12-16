const listeners = new Set<() => void>();

/** 확대한 종이가 움직일 때마다 알림. 손글씨 그림판이 보이는 부분을 다시 그리는 데 쓴다. */
export function onPaperMove(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

export function paperMoved() {
  for (const fn of listeners) fn();
}
