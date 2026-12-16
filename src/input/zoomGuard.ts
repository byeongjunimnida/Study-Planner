/**
 * 브라우저가 화면 전체를 확대하지 못하게 한다.
 * 안드로이드 접근성 설정의 "강제 확대"가 켜져 있으면 viewport의 확대 금지가 무시되므로, 두 손가락 동작을 직접 막는다.
 */
export function installZoomGuard() {
  const opts = { capture: true, passive: false } as const;
  let byFinger = false;
  window.addEventListener('pointerdown', (e) => { byFinger = e.pointerType === 'touch'; }, opts);
  const block = (e: TouchEvent) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
  // 손바닥을 댄 채 S펜으로 누르는 것은 확대가 아니므로 그대로 둔다.
  window.addEventListener('touchstart', (e) => { if (byFinger) block(e); }, opts);
  window.addEventListener('touchmove', block, opts);
  // 키보드·트랙패드로 하는 확대
  window.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, opts);
}
