/**
 * 손바닥 오입력 방지.
 * S펜이 닿아 있거나 막 쓰인 동안, 또는 접촉 면적이 넓은 터치는 앱에 전달하지 않는다.
 */
const PEN_GRACE_MS = 400;
const PALM_SIZE_PX = 60;

let penDown = false;
let lastPen = -Infinity;
let lastDownBlocked = false;
let lastBlocked = -Infinity;
const blocked = new Set<number>();
const penStartListeners = new Set<() => void>();

/** 손가락이 하던 일을 멈춰야 할 때 알림: S펜이 닿는 순간, 또는 두 손가락 확대가 시작될 때 */
export function onPenStart(fn: () => void) {
  penStartListeners.add(fn);
  return () => void penStartListeners.delete(fn);
}

/** 이미 닿아 있는 손가락의 탭·길게 누르기를 멈춘다. */
export function cancelTouches() {
  for (const fn of penStartListeners) fn();
}

export function installPalmGuard() {
  const now = () => performance.now();
  const stop = (e: Event) => {
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  };
  const opts = { capture: true, passive: false } as const;

  window.addEventListener('pointerdown', (e) => {
    lastDownBlocked = false;
    if (e.pointerType === 'pen') {
      penDown = true;
      lastPen = now();
      cancelTouches();
      return;
    }
    if (e.pointerType !== 'touch') return;
    const palm = e.width > PALM_SIZE_PX || e.height > PALM_SIZE_PX;
    if (penDown || palm || now() - lastPen < PEN_GRACE_MS) {
      blocked.add(e.pointerId);
      lastDownBlocked = true;
      lastBlocked = now();
      stop(e);
    }
  }, opts);

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'pen') lastPen = now();
    else if (blocked.has(e.pointerId)) stop(e);
  }, opts);

  for (const type of ['pointerup', 'pointercancel'] as const) {
    window.addEventListener(type, (e) => {
      if (e.pointerType === 'pen') {
        penDown = false;
        lastPen = now();
      } else if (blocked.delete(e.pointerId)) {
        lastBlocked = now();
        stop(e);
      }
    }, opts);
  }

  // pointerdown 바로 뒤에 오는 touchstart를 막아 스크롤·클릭으로 이어지지 않게 한다.
  window.addEventListener('touchstart', (e) => {
    if (lastDownBlocked) stop(e);
  }, opts);
  window.addEventListener('click', (e) => {
    if ((e as PointerEvent).pointerType === 'touch' && now() - lastBlocked < 300) stop(e);
  }, opts);
}
