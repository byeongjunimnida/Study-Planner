/** 종이를 얼마나 키우고 어디로 옮겼는지. scale 1이면 화면에 딱 맞는 원래 크기 */
export interface ZoomView { scale: number; x: number; y: number }
/** 손가락들의 가운데 점과 벌어진 거리. 손가락이 하나면 거리는 0 */
export interface Grip { x: number; y: number; spread: number }

export const FIT: ZoomView = { scale: 1, x: 0, y: 0 };
export const MAX_ZOOM = 3;
/** 이보다 조금 커졌으면 원래 크기로 본다. */
const SNAP = 1.05;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function gripOf(points: { x: number; y: number }[]): Grip {
  const [a, b] = points;
  if (!a) return { x: 0, y: 0, spread: 0 };
  if (!b) return { ...a, spread: 0 };
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
}

/** 손가락이 from에서 to로 움직인 만큼 키우고 옮긴다. 종이가 화면 밖으로 빠져나가지 않는다. */
export function moveView(view: ZoomView, from: Grip, to: Grip, size: { width: number; height: number }): ZoomView {
  const ratio = from.spread > 0 && to.spread > 0 ? to.spread / from.spread : 1;
  const scale = clamp(view.scale * ratio, 1, MAX_ZOOM);
  const k = scale / view.scale;
  return {
    scale,
    x: clamp(to.x - (from.x - view.x) * k, size.width * (1 - scale), 0),
    y: clamp(to.y - (from.y - view.y) * k, size.height * (1 - scale), 0),
  };
}

export const settleView = (view: ZoomView): ZoomView => (view.scale < SNAP ? FIT : view);
