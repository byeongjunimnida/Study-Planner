export interface Rect { x: number; y: number; width: number; height: number }
/** 손글씨 그림판이 종이의 어느 부분을 얼마나 촘촘하게 그리는지(종이 좌표) */
export interface InkWindow extends Rect { ratio: number }

/** 그림판 하나에 쓰는 점의 수 한도. 태블릿 메모리를 지킨다. */
const MAX_PIXELS = 8_000_000;
/** 종이를 옮길 때 바로 비지 않도록 보이는 부분보다 넓게 그린다. */
const MARGIN = 0.2;

/**
 * 종이 전체를 화면만큼 선명하게 그릴 수 있으면 전체를, 크게 키워서 안 되면 보이는 부분만 그린다.
 * @param visible 화면에 보이는 종이 부분
 * @param sharp 화면과 똑같이 선명하려면 필요한 배율
 */
export function inkWindow(paper: { width: number; height: number }, visible: Rect, sharp: number): InkWindow {
  const fit = (r: Rect): InkWindow => ({ ...r, ratio: Math.min(sharp, Math.sqrt(MAX_PIXELS / (r.width * r.height))) });
  const whole = fit({ x: 0, y: 0, ...paper });
  if (whole.ratio === sharp || visible.width <= 0 || visible.height <= 0) return whole;
  const x = Math.max(0, visible.x - visible.width * MARGIN);
  const y = Math.max(0, visible.y - visible.height * MARGIN);
  return fit({
    x, y,
    width: Math.min(paper.width, visible.x + visible.width * (1 + MARGIN)) - x,
    height: Math.min(paper.height, visible.y + visible.height * (1 + MARGIN)) - y,
  });
}

/** 종이가 움직인 뒤 다시 그려야 하는지: 안 그린 부분이 보이거나, 눈에 띄게 흐려졌을 때 */
export function needsRedraw(w: InkWindow, visible: Rect, sharp: number): boolean {
  if (visible.width <= 0 || visible.height <= 0) return false;
  const slack = 0.5;
  const covered = visible.x >= w.x - slack && visible.y >= w.y - slack
    && visible.x + visible.width <= w.x + w.width + slack && visible.y + visible.height <= w.y + w.height + slack;
  return !covered || sharp > w.ratio * 1.4;
}
