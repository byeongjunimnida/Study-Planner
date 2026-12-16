/** 획 위에 (x, y)를 중심으로 한 반지름 r의 지우개가 닿았는지 */
export function strokeHit(points: number[], x: number, y: number, r: number): boolean {
  const r2 = r * r;
  if (points.length === 3) return (points[0]! - x) ** 2 + (points[1]! - y) ** 2 <= r2;
  for (let i = 0; i + 5 < points.length; i += 3) {
    const ax = points[i]!, ay = points[i + 1]!;
    const dx = points[i + 3]! - ax, dy = points[i + 4]! - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2)) : 0;
    if ((ax + t * dx - x) ** 2 + (ay + t * dy - y) ** 2 <= r2) return true;
  }
  return false;
}
