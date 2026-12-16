/** 손으로 그은 듯한 형광펜 모양. 위치마다 값이 고정되어 다시 그려도 모양이 바뀌지 않는다. */
const STEP = 11;

function noise(seed: number, i: number): number {
  const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
}

/** 양 끝은 일자로 끊기고 위아래 가장자리만 미세하게 고르지 않은 띠 */
export function roughBand(x0: number, x1: number, y: number, h: number, seed: number, wobble: number): string {
  const xs = [x0];
  for (let i = Math.floor(x0 / STEP) + 1; i * STEP < x1; i++) xs.push(i * STEP);
  xs.push(x1);
  const point = (x: number, edge: number, s: number) => `${x.toFixed(1)} ${(edge + noise(s, Math.round(x)) * wobble).toFixed(2)}`;
  const top = xs.map((x) => point(x, y, seed));
  const bottom = xs.reverse().map((x) => point(x, y + h, seed + 50));
  return `M${top.join('L')}L${bottom.join('L')}Z`;
}
